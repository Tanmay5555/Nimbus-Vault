import { describe, it, expect, vi, beforeEach } from 'vitest'
import { STORAGE_QUOTA_BYTES } from '@/utils/format'
import { resetMemoryRateLimits } from '@/utils/rate-limit'

const mockCreateClient = vi.fn()

vi.mock('@/utils/supabase/server', () => ({
    createClient: () => mockCreateClient(),
    createAdminClient: () => {
        throw new Error('No admin client in unit test')
    },
}))

import { POST as uploadCheck } from '@/app/api/files/upload-check/route'

describe('POST /api/files/upload-check', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        resetMemoryRateLimits()
    })

    it('rejects unauthenticated requests with 401', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/files/upload-check', {
            method: 'POST',
            body: JSON.stringify({ fileName: 'doc.pdf', fileSize: 1024 }),
        })
        const res = await uploadCheck(req)
        expect(res.status).toBe(401)
    })

    it('rejects blocked executable files with 400', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/files/upload-check', {
            method: 'POST',
            body: JSON.stringify({ fileName: 'malware.exe', fileSize: 1024 }),
        })
        const res = await uploadCheck(req)
        expect(res.status).toBe(400)
    })

    it('returns 413 when upload exceeds 10 GB user storage quota', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            from: () => ({
                select: () => ({
                    eq: () => ({
                        eq: async () => ({
                            data: [{ size_bytes: STORAGE_QUOTA_BYTES - 500 }],
                            error: null,
                        }),
                    }),
                }),
            }),
        })

        const req = new Request('http://localhost:3000/api/files/upload-check', {
            method: 'POST',
            body: JSON.stringify({ fileName: 'notes.pdf', fileSize: 1000 }),
        })
        const res = await uploadCheck(req)
        expect(res.status).toBe(413)
    })

    it('returns 200 when file is valid and within quota', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
            from: () => ({
                select: () => ({
                    eq: () => ({
                        eq: async () => ({
                            data: [{ size_bytes: 2048 }],
                            error: null,
                        }),
                    }),
                }),
            }),
        })

        const req = new Request('http://localhost:3000/api/files/upload-check', {
            method: 'POST',
            body: JSON.stringify({ fileName: 'notes.pdf', fileSize: 1024 }),
        })
        const res = await uploadCheck(req)
        const json = await res.json()
        expect(res.status).toBe(200)
        expect(json.allowed).toBe(true)
        expect(json.usedBytes).toBe(2048)
    })
})
