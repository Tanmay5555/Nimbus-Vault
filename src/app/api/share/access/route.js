import { createAdminClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { checkRateLimit, getClientIp } from '@/utils/rate-limit'

const TOKEN_REGEX = /^[a-zA-Z0-9_-]{8,128}$/

export async function POST(request) {
    try {
        const body = await request.json()
        const { token, password } = body || {}

        if (!token || typeof token !== 'string' || !TOKEN_REGEX.test(token)) {
            return NextResponse.json({ error: 'Valid token is required' }, { status: 400 })
        }

        const clientIp = getClientIp(request)
        const rate = await checkRateLimit(`share-access:${clientIp}:${token}`, {
            maxHits: 15,
            windowSeconds: 60,
        })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many access attempts. Please try again later.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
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
            .select('id, file_path, password_hash, expires_at, views')
            .eq('token', token)
            .single()

        if (error || !share) {
            return NextResponse.json({ error: 'Share not found' }, { status: 404 })
        }

        if (share.expires_at && new Date(share.expires_at) < new Date()) {
            return NextResponse.json({ error: 'Link expired' }, { status: 410 })
        }

        if (share.password_hash) {
            if (!password || typeof password !== 'string') {
                return NextResponse.json(
                    { error: 'Password required', isPasswordProtected: true },
                    { status: 401 }
                )
            }

            const match = await bcrypt.compare(password, share.password_hash)
            if (!match) {
                return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
            }
        }

        const fileName = share.file_path.split('/').pop() || 'download'

        const { data: signedData, error: signedError } = await supabase.storage
            .from('files')
            .createSignedUrl(share.file_path, 3600, { download: fileName })

        if (signedError || !signedData?.signedUrl) {
            const isMissing =
                signedError?.statusCode === '404' ||
                signedError?.status === 404 ||
                /not found|object not found/i.test(signedError?.message || '')
            if (isMissing) {
                return NextResponse.json({ error: 'Shared file no longer exists' }, { status: 404 })
            }
            console.error('Storage Signed URL Error:', signedError)
            return NextResponse.json({ error: 'Could not generate download link' }, { status: 500 })
        }

        const { error: rpcError } = await supabase.rpc('increment_share_views', {
            share_id: share.id,
        })
        if (rpcError) {
            await supabase
                .from('file_shares')
                .update({ views: (share.views || 0) + 1 })
                .eq('id', share.id)
        }

        return NextResponse.json({
            success: true,
            downloadUrl: signedData.signedUrl,
        })
    } catch (err) {
        console.error('Share Access Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
