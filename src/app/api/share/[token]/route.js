import { createAdminClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

const TOKEN_REGEX = /^[a-zA-Z0-9_-]{8,128}$/

export async function GET(request, { params }) {
    try {
        const { token } = await params

        if (!token || !TOKEN_REGEX.test(token)) {
            return NextResponse.json({ error: 'Invalid share token' }, { status: 400 })
        }

        let supabase
        try {
            supabase = createAdminClient()
        } catch {
            return NextResponse.json(
                { error: 'Sharing service is not configured on this server.' },
                { status: 503 }
            )
        }

        const { data: share, error } = await supabase
            .from('file_shares')
            .select('file_path, password_hash, expires_at')
            .eq('token', token)
            .single()

        if (error || !share) {
            return NextResponse.json({ error: 'Share not found' }, { status: 404 })
        }

        if (share.expires_at && new Date(share.expires_at) < new Date()) {
            return NextResponse.json({ error: 'Link expired' }, { status: 410 })
        }

        const fileName = share.file_path.split('/').pop()

        return NextResponse.json({
            valid: true,
            fileName,
            isPasswordProtected: Boolean(share.password_hash),
            expiresAt: share.expires_at,
        })
    } catch (err) {
        console.error('Share Metadata Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
