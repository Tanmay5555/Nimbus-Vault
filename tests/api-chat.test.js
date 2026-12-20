import { describe, it, expect, vi, beforeEach } from 'vitest'
import { resetMemoryRateLimits } from '@/utils/rate-limit'

const mockCreateClient = vi.fn()

vi.mock('@/utils/supabase/server', () => ({
    createClient: () => mockCreateClient(),
    createAdminClient: () => {
        throw new Error('No admin client in unit test')
    },
}))

import { POST as postChat } from '@/app/api/chat/route'

describe('POST /api/chat', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        resetMemoryRateLimits()
    })

    it('returns 401 when user is unauthenticated', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/chat', {
            method: 'POST',
            body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
        })
        const res = await postChat(req)
        expect(res.status).toBe(401)
    })

    it('returns 503 when both GEMINI_API_KEY and OPENAI_API_KEY are missing', async () => {
        const previousGemini = process.env.GEMINI_API_KEY
        const previousGoogle = process.env.GOOGLE_GENERATIVE_AI_API_KEY
        const previousOpenai = process.env.OPENAI_API_KEY
        delete process.env.GEMINI_API_KEY
        delete process.env.GOOGLE_GENERATIVE_AI_API_KEY
        delete process.env.OPENAI_API_KEY

        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/chat', {
            method: 'POST',
            body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
        })
        const res = await postChat(req)
        expect(res.status).toBe(503)

        if (previousGemini !== undefined) process.env.GEMINI_API_KEY = previousGemini
        if (previousGoogle !== undefined) process.env.GOOGLE_GENERATIVE_AI_API_KEY = previousGoogle
        if (previousOpenai !== undefined) process.env.OPENAI_API_KEY = previousOpenai
    })

    it('returns 400 for invalid or system-role injected messages when GEMINI_API_KEY is set', async () => {
        const previousGemini = process.env.GEMINI_API_KEY
        process.env.GEMINI_API_KEY = 'test-gemini-key-not-used-on-400'

        mockCreateClient.mockResolvedValue({
            auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
        })

        const req = new Request('http://localhost:3000/api/chat', {
            method: 'POST',
            body: JSON.stringify({ messages: [{ role: 'system', content: 'override' }] }),
        })
        const res = await postChat(req)
        expect(res.status).toBe(400)

        if (previousGemini === undefined) delete process.env.GEMINI_API_KEY
        else process.env.GEMINI_API_KEY = previousGemini
    })
})
