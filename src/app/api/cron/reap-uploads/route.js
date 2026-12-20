import { NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/server'

export async function POST(request) {
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret) {
        return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 503 })
    }

    const authHeader = request.headers.get('authorization') || ''
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const admin = createAdminClient()
        const { data, error } = await admin.rpc('reap_stale_pending_uploads')
        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        const reaped = Array.isArray(data) ? data : []
        const paths = reaped.map((r) => r.storage_path).filter(Boolean)
        if (paths.length > 0) {
            await admin.storage.from('files').remove(paths)
        }

        const totalRefundedBytes = reaped.reduce((sum, r) => sum + Number(r.refunded_bytes || 0), 0)
        return NextResponse.json({
            success: true,
            reapedCount: reaped.length,
            totalRefundedBytes,
        })
    } catch (err) {
        console.error('Reap Stale Uploads Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
