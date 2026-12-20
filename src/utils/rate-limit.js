import { createAdminClient } from '@/utils/supabase/server'

const memoryStore = new Map()
let warnedFallback = false

function checkMemoryRateLimit(key, maxHits, windowSeconds) {
    const now = Date.now()
    const windowMs = windowSeconds * 1000
    const entry = memoryStore.get(key)

    if (!entry || now - entry.windowStart >= windowMs) {
        memoryStore.set(key, { hits: 1, windowStart: now })
        return { allowed: true, remaining: Math.max(0, maxHits - 1), retryAfter: windowSeconds }
    }

    entry.hits += 1
    const elapsedSec = Math.floor((now - entry.windowStart) / 1000)
    return {
        allowed: entry.hits <= maxHits,
        remaining: Math.max(0, maxHits - entry.hits),
        retryAfter: Math.max(1, windowSeconds - elapsedSec),
    }
}

export function getClientIp(request) {
    const forwarded = request.headers.get('x-forwarded-for')
    if (forwarded) {
        return forwarded.split(',')[0].trim()
    }
    return request.headers.get('x-real-ip') || 'unknown'
}

export async function checkRateLimit(key, { maxHits = 30, windowSeconds = 60 } = {}) {
    try {
        const admin = createAdminClient()
        const { data, error } = await admin.rpc('check_rate_limit', {
            rate_key: key,
            max_hits: maxHits,
            window_seconds: windowSeconds,
        })

        const row = Array.isArray(data) ? data[0] : data
        if (!error && row && typeof row.allowed === 'boolean') {
            return {
                allowed: row.allowed,
                remaining: row.remaining ?? 0,
                retryAfter: row.reset_after_seconds ?? windowSeconds,
            }
        }
    } catch {
        if (process.env.NODE_ENV === 'production' && !warnedFallback) {
            warnedFallback = true
            console.warn('Rate limiter fell back to in-memory store because Supabase admin RPC is unavailable.')
        }
    }

    return checkMemoryRateLimit(key, maxHits, windowSeconds)
}

export function resetMemoryRateLimits() {
    memoryStore.clear()
}
