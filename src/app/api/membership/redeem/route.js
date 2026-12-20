import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { checkRateLimit } from '@/utils/rate-limit'
import { fetchEffectiveMembership, isMissingMigrationRpcError } from '@/utils/membership'

export async function POST(request) {
    try {
        const supabase = await createClient()
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const rate = await checkRateLimit(`promo-redeem:${user.id}`, {
            maxHits: 10,
            windowSeconds: 60,
        })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many redemption attempts. Please wait a minute.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
        }

        const body = await request.json().catch(() => ({}))
        const rawCode = typeof body?.code === 'string' ? body.code.trim() : ''
        if (!rawCode || rawCode.length > 64) {
            return NextResponse.json({ error: 'Please enter a valid promo code.' }, { status: 400 })
        }

        const { data, error } = await supabase.rpc('redeem_promo_code', {
            p_user_id: user.id,
            p_code: rawCode,
        })

        if (error) {
            if (isMissingMigrationRpcError(error)) {
                return NextResponse.json(
                    { error: 'Please run supabase/migrations/20261220_membership_quota.sql in Supabase SQL Editor to enable promo codes.' },
                    { status: 503 }
                )
            }
            return NextResponse.json({ error: error.message || 'Promo redemption failed' }, { status: 500 })
        }

        const result = Array.isArray(data) ? data[0] : data
        if (!result?.ok) {
            const codeMap = {
                INVALID_CODE: { status: 404, msg: 'Invalid promo code.' },
                PROMO_EXPIRED: { status: 410, msg: 'This promo code has expired.' },
                PROMO_EXHAUSTED: { status: 409, msg: 'This promo code has reached its usage limit.' },
            }
            const mapped = codeMap[result?.error_code] || {
                status: 400,
                msg: 'Unable to redeem promo code.',
            }
            return NextResponse.json({ error: mapped.msg, code: result?.error_code }, { status: mapped.status })
        }

        const membership = await fetchEffectiveMembership(supabase, user.id)
        return NextResponse.json({
            success: true,
            membership,
        })
    } catch (err) {
        console.error('Promo Redeem Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
