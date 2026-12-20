import { describe, it, expect, vi, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { resetMemoryRateLimits } from '@/utils/rate-limit'

const mockCreateClient = vi.fn()
const mockCreateAdminClient = vi.fn()

vi.mock('@/utils/supabase/server', () => ({
    createClient: () => mockCreateClient(),
    createAdminClient: () => mockCreateAdminClient(),
}))

import { POST as createShare } from '@/app/api/share/create/route'
import { GET as getShareMeta } from '@/app/api/share/[token]/route'
import { POST as accessShare } from '@/app/api/share/access/route'

describe('Share API routes', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        resetMemoryRateLimits()
    })

    it('rejects unauthenticated requests to /api/share/create with 401', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/share/create', {
            method: 'POST',
            body: JSON.stringify({ filePath: 'u1/doc.pdf' }),
        })
        const res = await createShare(req)
        expect(res.status).toBe(401)
    })

    it('blocks IDOR cross-user filePath in /api/share/create with 403', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'user-a' } }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/share/create', {
            method: 'POST',
            body: JSON.stringify({ filePath: 'user-b/secret.pdf' }),
        })
        const res = await createShare(req)
        expect(res.status).toBe(403)
    })

    it('creates a valid password-protected share link for Pro tier and blocks Free tier with 403', async () => {
        mockCreateClient.mockResolvedValueOnce({
            auth: { getUser: async () => ({ data: { user: { id: 'user-free' } }, error: null }) },
            storage: {
                from: () => ({
                    list: async () => ({
                        data: [{ name: 'doc.pdf', metadata: { size: 123 } }],
                        error: null,
                    }),
                }),
            },
            rpc: async () => ({
                data: [{
                    user_id: 'user-free',
                    tier_id: 'free',
                    status: 'active',
                    storage_limit_bytes: 1073741824,
                    storage_used_bytes: 0,
                }],
                error: null,
            }),
        })

        const freeReq = new Request('http://localhost:3000/api/share/create', {
            method: 'POST',
            body: JSON.stringify({ filePath: 'user-free/doc.pdf', password: 'secret' }),
        })
        const freeRes = await createShare(freeReq)
        expect(freeRes.status).toBe(403)

        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'user-a' } }, error: null }) },
            storage: {
                from: () => ({
                    list: async () => ({
                        data: [{ name: 'doc.pdf', metadata: { size: 123 } }],
                        error: null,
                    }),
                }),
            },
            rpc: async () => ({
                data: [{
                    user_id: 'user-a',
                    tier_id: 'pro',
                    status: 'active',
                    storage_limit_bytes: 53687091200,
                    storage_used_bytes: 0,
                }],
                error: null,
            }),
            from: () => ({
                insert: () => ({
                    select: () => ({
                        single: async () => ({ data: { id: 'share-1' }, error: null }),
                    }),
                }),
            }),
        })

        const req = new Request('http://localhost:3000/api/share/create', {
            method: 'POST',
            body: JSON.stringify({ filePath: 'user-a/doc.pdf', password: 'secret' }),
        })
        const res = await createShare(req)
        const json = await res.json()
        expect(res.status).toBe(200)
        expect(json.success).toBe(true)
        expect(json.token).toMatch(/^[a-f0-9]{32}$/)
    })

    it('returns 410 Gone for expired share links in GET /api/share/[token]', async () => {
        mockCreateAdminClient.mockReturnValue({
            from: () => ({
                select: () => ({
                    eq: () => ({
                        single: async () => ({
                            data: {
                                file_path: 'user-a/doc.pdf',
                                password_hash: null,
                                expires_at: new Date(Date.now() - 60_000).toISOString(),
                            },
                            error: null,
                        }),
                    }),
                }),
            }),
        })

        const res = await getShareMeta(new Request('http://localhost:3000/api/share/abcd1234abcd1234'), {
            params: Promise.resolve({ token: 'abcd1234abcd1234' }),
        })
        expect(res.status).toBe(410)
    })

    it('rejects wrong passwords with 401 and returns signed URL on valid password in /api/share/access', async () => {
        const hash = await bcrypt.hash('correct-pass', 10)
        const adminClient = {
            from: () => ({
                select: () => ({
                    eq: () => ({
                        single: async () => ({
                            data: {
                                id: 's1',
                                file_path: 'user-a/doc.pdf',
                                password_hash: hash,
                                expires_at: null,
                                views: 0,
                            },
                            error: null,
                        }),
                    }),
                }),
                update: () => ({ eq: async () => ({ error: null }) }),
            }),
            storage: {
                from: () => ({
                    createSignedUrl: async () => ({
                        data: { signedUrl: 'https://signed.example.com/doc.pdf' },
                        error: null,
                    }),
                }),
            },
            rpc: async () => ({ error: null }),
        }
        mockCreateAdminClient.mockReturnValue(adminClient)

        const badReq = new Request('http://localhost:3000/api/share/access', {
            method: 'POST',
            body: JSON.stringify({ token: 'abcd1234abcd1234', password: 'wrong' }),
        })
        const badRes = await accessShare(badReq)
        expect(badRes.status).toBe(401)

        const okReq = new Request('http://localhost:3000/api/share/access', {
            method: 'POST',
            body: JSON.stringify({ token: 'abcd1234abcd1234', password: 'correct-pass' }),
        })
        const okRes = await accessShare(okReq)
        const okJson = await okRes.json()
        expect(okRes.status).toBe(200)
        expect(okJson.downloadUrl).toBe('https://signed.example.com/doc.pdf')
    })

    it('returns 503 when admin credentials are missing and 404 when shared file was deleted', async () => {
        mockCreateAdminClient.mockImplementationOnce(() => {
            throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY')
        })
        const unconfiguredRes = await getShareMeta(
            new Request('http://localhost:3000/api/share/abcd1234abcd1234'),
            { params: Promise.resolve({ token: 'abcd1234abcd1234' }) }
        )
        expect(unconfiguredRes.status).toBe(503)

        mockCreateAdminClient.mockReturnValue({
            from: () => ({
                select: () => ({
                    eq: () => ({
                        single: async () => ({
                            data: {
                                id: 's2',
                                file_path: 'user-a/deleted.pdf',
                                password_hash: null,
                                expires_at: null,
                                views: 0,
                            },
                            error: null,
                        }),
                    }),
                }),
            }),
            storage: {
                from: () => ({
                    createSignedUrl: async () => ({
                        data: null,
                        error: { statusCode: '404', message: 'Object not found' },
                    }),
                }),
            },
        })
        const missingFileRes = await accessShare(
            new Request('http://localhost:3000/api/share/access', {
                method: 'POST',
                body: JSON.stringify({ token: 'abcd1234abcd1234' }),
            })
        )
        expect(missingFileRes.status).toBe(404)
    })
})
