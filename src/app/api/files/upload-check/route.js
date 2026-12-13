import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { validateUploadFile } from '@/utils/validation'
import { STORAGE_QUOTA_BYTES } from '@/utils/format'
import { checkRateLimit } from '@/utils/rate-limit'

export async function POST(request) {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const rate = await checkRateLimit(`upload-check:${user.id}`, {
            maxHits: 60,
            windowSeconds: 60,
        })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many upload requests. Please try again shortly.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
        }

        const body = await request.json()
        const { fileName, fileSize } = body || {}

        const validation = validateUploadFile({ name: fileName, size: fileSize })
        if (!validation.valid) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const { data: items, error: queryError } = await supabase
            .from('vault_items')
            .select('size_bytes')
            .eq('user_id', user.id)
            .eq('is_trashed', false)

        if (queryError) {
            return NextResponse.json(
                { error: 'Failed to verify storage quota' },
                { status: 500 }
            )
        }

        const usedBytes = (items || []).reduce((sum, item) => sum + (item.size_bytes || 0), 0)
        if (usedBytes + fileSize > STORAGE_QUOTA_BYTES) {
            return NextResponse.json(
                { error: 'Storage quota exceeded (10 GB limit).' },
                { status: 413 }
            )
        }

        return NextResponse.json({
            allowed: true,
            usedBytes,
            quotaBytes: STORAGE_QUOTA_BYTES,
        })
    } catch (err) {
        console.error('Upload Check Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
