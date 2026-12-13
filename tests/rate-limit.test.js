import { describe, it, expect, beforeEach } from 'vitest'
import { checkRateLimit, getClientIp, resetMemoryRateLimits } from '@/utils/rate-limit'

describe('Rate limit utilities', () => {
    beforeEach(() => {
        resetMemoryRateLimits()
    })

    it('extracts client IP from x-forwarded-for or x-real-ip', () => {
        const req1 = new Request('http://localhost:3000', {
            headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
        })
        expect(getClientIp(req1)).toBe('203.0.113.10')

        const req2 = new Request('http://localhost:3000', {
            headers: { 'x-real-ip': '198.51.100.2' },
        })
        expect(getClientIp(req2)).toBe('198.51.100.2')
    })

    it('enforces maxHits within the rate-limit window', async () => {
        const r1 = await checkRateLimit('test-key', { maxHits: 2, windowSeconds: 60 })
        const r2 = await checkRateLimit('test-key', { maxHits: 2, windowSeconds: 60 })
        const r3 = await checkRateLimit('test-key', { maxHits: 2, windowSeconds: 60 })

        expect(r1.allowed).toBe(true)
        expect(r2.allowed).toBe(true)
        expect(r3.allowed).toBe(false)
        expect(r3.remaining).toBe(0)
    })
})
