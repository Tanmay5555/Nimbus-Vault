import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockCreateClient = vi.fn()

vi.mock('@/utils/supabase/server', () => ({
    createClient: () => mockCreateClient(),
}))

import { GET as authCallback } from '@/app/auth/callback/route'

describe('GET /auth/callback', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('neutralizes open redirects in the next query parameter', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { exchangeCodeForSession: async () => ({ error: null }) },
        })

        const req = new Request('https://nimbus.example.com/auth/callback?code=abc&next=//evil.com')
        const res = await authCallback(req)
        expect(res.status).toBe(307)
        expect(res.headers.get('location')).toBe('https://nimbus.example.com/')
    })

    it('allows safe relative next redirects', async () => {
        mockCreateClient.mockResolvedValue({
            auth: { exchangeCodeForSession: async () => ({ error: null }) },
        })

        const req = new Request('https://nimbus.example.com/auth/callback?code=abc&next=/profile')
        const res = await authCallback(req)
        expect(res.status).toBe(307)
        expect(res.headers.get('location')).toBe('https://nimbus.example.com/profile')
    })

    it('redirects to /auth/auth-code-error when code is missing or invalid', async () => {
        const req = new Request('https://nimbus.example.com/auth/callback')
        const res = await authCallback(req)
        expect(res.status).toBe(307)
        expect(res.headers.get('location')).toBe('https://nimbus.example.com/auth/auth-code-error')
    })
})
