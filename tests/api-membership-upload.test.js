import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PLAN_RULES } from '@/config/plans'
import { resetMemoryRateLimits } from '@/utils/rate-limit'

const mockCreateClient = vi.fn()
const mockCreateAdminClient = vi.fn()

vi.mock('@/utils/supabase/server', () => ({
    createClient: () => mockCreateClient(),
    createAdminClient: () => mockCreateAdminClient(),
}))

import { GET as getMembershipMe } from '@/app/api/membership/me/route'
import { POST as redeemPromo } from '@/app/api/membership/redeem/route'
import { POST as initUpload } from '@/app/api/files/init-upload/route'
import { POST as completeUpload } from '@/app/api/files/complete-upload/route'
import { DELETE as deleteFileRoute } from '@/app/api/files/[fileId]/route'
import { POST as reapUploads } from '@/app/api/cron/reap-uploads/route'

describe('Membership & 3-Step Atomic Quota Enforcement', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        resetMemoryRateLimits()
    })

    it('GET /api/membership/me returns 401 when unauthenticated and returns tier rules when signed in', async () => {
        mockCreateClient.mockResolvedValueOnce({
            auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        })
        const unauthRes = await getMembershipMe()
        expect(unauthRes.status).toBe(401)

        mockCreateClient.mockResolvedValueOnce({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            rpc: async () => ({
                data: [{
                    user_id: 'u1',
                    tier_id: 'free',
                    status: 'active',
                    source: 'default',
                    storage_limit_bytes: PLAN_RULES.free.storageLimitBytes,
                    storage_used_bytes: 1024,
                    valid_until: null,
                }],
                error: null,
            }),
        })
        const okRes = await getMembershipMe()
        const json = await okRes.json()
        expect(okRes.status).toBe(200)
        expect(json.tier).toBe('free')
        expect(json.storageLimitBytes).toBe(PLAN_RULES.free.storageLimitBytes)
        expect(json.rules.allowPasswordLinks).toBe(false)
    })

    it('POST /api/files/init-upload rejects 60 MB file on free tier with 403 FILE_TOO_LARGE_FOR_TIER', async () => {
        const storageSpy = vi.fn()
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            rpc: async (fnName) => {
                if (fnName === 'get_or_refresh_membership') {
                    return {
                        data: [{
                            user_id: 'u1',
                            tier_id: 'free',
                            status: 'active',
                            storage_limit_bytes: PLAN_RULES.free.storageLimitBytes,
                            storage_used_bytes: 0,
                        }],
                        error: null,
                    }
                }
                return { data: null, error: null }
            },
            storage: { from: storageSpy },
        })

        const req = new Request('http://localhost:3000/api/files/init-upload', {
            method: 'POST',
            body: JSON.stringify({
                fileName: 'big-video.mp4',
                mimeType: 'video/mp4',
                sizeBytes: 60 * 1024 * 1024,
            }),
        })
        const res = await initUpload(req)
        const json = await res.json()
        expect(res.status).toBe(403)
        expect(json.error).toBe('FILE_TOO_LARGE_FOR_TIER')
        expect(storageSpy).not.toHaveBeenCalled()
    })

    it('enforces atomic quota under 5 concurrent init-upload requests (only fitting uploads succeed)', async () => {
        let simulatedUsed = PLAN_RULES.free.storageLimitBytes - 20 * 1024 * 1024 // 20 MB free space left
        const chunkSize = 10 * 1024 * 1024 // 5 concurrent x 10 MB = 50 MB (only 2 should fit!)

        mockCreateClient.mockImplementation(async () => ({
            auth: { getUser: async () => ({ data: { user: { id: 'u-conc' } }, error: null }) },
            rpc: async (fnName, params) => {
                if (fnName === 'get_or_refresh_membership') {
                    return {
                        data: [{
                            user_id: 'u-conc',
                            tier_id: 'free',
                            status: 'active',
                            storage_limit_bytes: PLAN_RULES.free.storageLimitBytes,
                            storage_used_bytes: simulatedUsed,
                        }],
                        error: null,
                    }
                }
                if (fnName === 'reserve_storage_quota') {
                    if (simulatedUsed + params.p_size_bytes > PLAN_RULES.free.storageLimitBytes) {
                        return { data: null, error: { message: 'STORAGE_QUOTA_EXCEEDED' } }
                    }
                    simulatedUsed += params.p_size_bytes
                    const id = `11111111-1111-4111-8111-${String(simulatedUsed).slice(0, 12).padStart(12, '0')}`
                    return {
                        data: [{ file_id: id, storage_path: `u-conc/${id}-${params.p_file_name}` }],
                        error: null,
                    }
                }
                return { data: null, error: null }
            },
            storage: {
                from: () => ({
                    createSignedUploadUrl: async (path) => ({
                        data: { signedUrl: `https://storage.example.com/${path}`, token: 'tok', path },
                        error: null,
                    }),
                }),
            },
        }))

        const requests = Array.from({ length: 5 }, (_, idx) =>
            initUpload(
                new Request('http://localhost:3000/api/files/init-upload', {
                    method: 'POST',
                    body: JSON.stringify({
                        fileName: `part-${idx}.bin`,
                        mimeType: 'application/octet-stream',
                        sizeBytes: chunkSize,
                    }),
                })
            )
        )
        const responses = await Promise.all(requests)
        const statuses = responses.map((r) => r.status)

        expect(statuses.filter((s) => s === 200)).toHaveLength(2)
        expect(statuses.filter((s) => s === 403)).toHaveLength(3)
    })

    it('POST /api/files/complete-upload rolls back tampered upload when actual size > reserved size', async () => {
        const fileId = '11111111-1111-4111-8111-111111111111'
        const storagePath = `u1/${fileId}-spoof.bin`
        const removeSpy = vi.fn().mockResolvedValue({ error: null })

        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            from: () => ({
                select: () => ({
                    eq: () => ({
                        eq: () => ({
                            single: async () => ({
                                data: {
                                    id: fileId,
                                    user_id: 'u1',
                                    storage_path: storagePath,
                                    file_name: 'spoof.bin',
                                    mime_type: 'application/octet-stream',
                                    size_bytes: 1024, // Claimed 1 KB
                                    status: 'pending',
                                },
                                error: null,
                            }),
                        }),
                    }),
                }),
            }),
            storage: {
                from: () => ({
                    list: async () => ({
                        data: [{ name: `${fileId}-spoof.bin`, metadata: { size: 10 * 1024 * 1024 } }], // Uploaded 10 MB
                        error: null,
                    }),
                    remove: removeSpy,
                }),
            },
            rpc: async (fnName, params) => {
                expect(fnName).toBe('complete_file_upload')
                expect(params.p_actual_size_bytes).toBe(10 * 1024 * 1024)
                return {
                    data: [{ ok: false, error_code: 'SIZE_MISMATCH', storage_path: storagePath }],
                    error: null,
                }
            },
        })

        const req = new Request('http://localhost:3000/api/files/complete-upload', {
            method: 'POST',
            body: JSON.stringify({ fileId }),
        })
        const res = await completeUpload(req)
        const json = await res.json()
        expect(res.status).toBe(400)
        expect(json.error).toBe('FILE_SIZE_MISMATCH')
        expect(removeSpy).toHaveBeenCalledWith([storagePath])
    })

    it('DELETE /api/files/[fileId] decrements storage quota and deletes storage object', async () => {
        const fileId = '22222222-2222-4222-8222-222222222222'
        const storagePath = `u1/${fileId}-notes.pdf`
        const removeSpy = vi.fn().mockResolvedValue({ error: null })

        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            rpc: async () => ({
                data: [{ deleted: true, storage_path: storagePath, released_bytes: 4096 }],
                error: null,
            }),
            storage: { from: () => ({ remove: removeSpy }) },
            from: () => ({
                delete: () => ({
                    eq: () => ({
                        eq: async () => ({ error: null }),
                    }),
                }),
            }),
        })

        const res = await deleteFileRoute(
            new Request(`http://localhost:3000/api/files/${fileId}`, { method: 'DELETE' }),
            { params: Promise.resolve({ fileId }) }
        )
        const json = await res.json()
        expect(res.status).toBe(200)
        expect(json.releasedBytes).toBe(4096)
        expect(removeSpy).toHaveBeenCalledWith([storagePath])
    })

    it('POST /api/membership/redeem upgrades user tier and returns updated rules', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            rpc: async (fnName) => {
                if (fnName === 'redeem_promo_code') {
                    return {
                        data: [{
                            ok: true,
                            tier_id: 'pro',
                            storage_limit_bytes: PLAN_RULES.pro.storageLimitBytes,
                            valid_until: '2027-01-20T00:00:00.000Z',
                        }],
                        error: null,
                    }
                }
                return {
                    data: [{
                        user_id: 'u1',
                        tier_id: 'pro',
                        status: 'active',
                        source: 'promo_code',
                        storage_limit_bytes: PLAN_RULES.pro.storageLimitBytes,
                        storage_used_bytes: 0,
                        valid_until: '2027-01-20T00:00:00.000Z',
                    }],
                    error: null,
                }
            },
        })

        const res = await redeemPromo(
            new Request('http://localhost:3000/api/membership/redeem', {
                method: 'POST',
                body: JSON.stringify({ code: 'BETA50' }),
            })
        )
        const json = await res.json()
        expect(res.status).toBe(200)
        expect(json.membership.tier).toBe('pro')
        expect(json.membership.rules.allowPasswordLinks).toBe(true)
    })

    it('POST /api/cron/reap-uploads enforces CRON_SECRET and cleans stale pending files', async () => {
        const previousSecret = process.env.CRON_SECRET
        process.env.CRON_SECRET = 'cron-test-secret'
        const removeSpy = vi.fn().mockResolvedValue({ error: null })

        mockCreateAdminClient.mockReturnValue({
            rpc: async () => ({
                data: [{ file_id: 'f1', storage_path: 'u1/f1-stale.bin', refunded_bytes: 2048 }],
                error: null,
            }),
            storage: { from: () => ({ remove: removeSpy }) },
        })

        const unauthRes = await reapUploads(
            new Request('http://localhost:3000/api/cron/reap-uploads', { method: 'POST' })
        )
        expect(unauthRes.status).toBe(401)

        const okRes = await reapUploads(
            new Request('http://localhost:3000/api/cron/reap-uploads', {
                method: 'POST',
                headers: { authorization: 'Bearer cron-test-secret' },
            })
        )
        const okJson = await okRes.json()
        expect(okRes.status).toBe(200)
        expect(okJson.reapedCount).toBe(1)
        expect(okJson.totalRefundedBytes).toBe(2048)
        expect(removeSpy).toHaveBeenCalledWith(['u1/f1-stale.bin'])

        if (previousSecret === undefined) delete process.env.CRON_SECRET
        else process.env.CRON_SECRET = previousSecret
    })

    it('falls back cleanly on free plan when SQL migration RPCs and vault_items table are not installed yet', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u-free' } }, error: null }) },
            rpc: async (fnName) => ({
                data: null,
                error: {
                    code: 'PGRST202',
                    message: `Could not find the function public.${fnName} in the schema cache`,
                },
            }),
            from: () => ({
                select: () => ({
                    eq: async () => ({
                        data: null,
                        error: {
                            code: 'PGRST205',
                            message: "Could not find the table 'public.vault_items' in the schema cache",
                        },
                    }),
                }),
            }),
            storage: {
                from: () => ({
                    list: async (prefix) => {
                        if (prefix === 'u-free/') {
                            return {
                                data: [{ name: 'hello.txt', metadata: { size: 2048 } }],
                                error: null,
                            }
                        }
                        return { data: [], error: null }
                    },
                    createSignedUploadUrl: async (path) => ({
                        data: {
                            signedUrl: `https://example.supabase.co/storage/v1/object/upload/sign/files/${path}?token=tok`,
                            token: 'tok',
                            path,
                        },
                        error: null,
                    }),
                }),
            },
        })

        const meRes = await getMembershipMe()
        const meJson = await meRes.json()
        expect(meRes.status).toBe(200)
        expect(meJson.tier).toBe('free')
        expect(meJson.storageUsedBytes).toBe(2048)
        expect(meJson.storageLimitBytes).toBe(PLAN_RULES.free.storageLimitBytes)

        const okUploadRes = await initUpload(
            new Request('http://localhost:3000/api/files/init-upload', {
                method: 'POST',
                body: JSON.stringify({
                    fileName: 'notes.txt',
                    mimeType: 'text/plain',
                    sizeBytes: 1024,
                }),
            })
        )
        const okUploadJson = await okUploadRes.json()
        expect(okUploadRes.status).toBe(200)
        expect(okUploadJson.fallbackMode).toBe(true)
        expect(okUploadJson.storagePath).toBe('u-free/notes.txt')
    })
})
