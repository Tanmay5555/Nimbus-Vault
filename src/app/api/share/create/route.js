
import crypto from 'node:crypto'
import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { validateStorageFilePath } from '@/utils/validation'
import { checkRateLimit } from '@/utils/rate-limit'
import { fetchEffectiveMembership } from '@/utils/membership'

export async function POST(request) {
    try {
        const supabase = await createClient()

        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const rate = await checkRateLimit(`share-create:${user.id}`, { maxHits: 30, windowSeconds: 60 })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many share links created. Please wait a minute.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
        }

        const body = await request.json()
        const { filePath, password, expiresAt } = body || {}

        if (!filePath || typeof filePath !== 'string') {
            return NextResponse.json({ error: 'File path is required' }, { status: 400 })
        }

        const normalizedPath = validateStorageFilePath(filePath, user.id)
        if (!normalizedPath) {
            return NextResponse.json({ error: 'Forbidden: invalid or unauthorized file path' }, { status: 403 })
        }

        const lastSlash = normalizedPath.lastIndexOf('/')
        const dirPath = normalizedPath.slice(0, lastSlash)
        const fileName = normalizedPath.slice(lastSlash + 1)

        const { data: storageItems, error: listError } = await supabase.storage
            .from('files')
            .list(dirPath, { search: fileName, limit: 100 })

        if (listError) {
            return NextResponse.json({ error: 'Failed to verify file existence' }, { status: 500 })
        }

        const fileExists = storageItems?.some((item) => item.name === fileName && item.metadata)
        if (!fileExists) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 })
        }

        let passwordHash = null
        if (password !== null && password !== undefined && password !== '') {
            const membership = await fetchEffectiveMembership(supabase, user.id)
            if (!membership.rules.allowPasswordLinks) {
                return NextResponse.json(
                    {
                        error: 'PASSWORD_LINKS_REQUIRE_PRO',
                        message: 'Password-protected share links require a Pro or Enterprise plan.',
                    },
                    { status: 403 }
                )
            }
            if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
                return NextResponse.json(
                    { error: 'Password must be between 4 and 128 characters' },
                    { status: 400 }
                )
            }
            passwordHash = await bcrypt.hash(password, 10)
        }

        let validExpiresAt = null
        if (expiresAt !== null && expiresAt !== undefined && expiresAt !== '') {
            const parsedDate = new Date(expiresAt)
            if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
                return NextResponse.json(
                    { error: 'Expiration date must be a valid future date' },
                    { status: 400 }
                )
            }
            validExpiresAt = parsedDate.toISOString()
        }

        const token = crypto.randomBytes(16).toString('hex')

        const { error } = await supabase
            .from('file_shares')
            .insert({
                user_id: user.id,
                file_path: normalizedPath,
                token,
                password_hash: passwordHash,
                expires_at: validExpiresAt,
            })
            .select('id')
            .single()

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        const shareUrl = `${new URL(request.url).origin}/share/${token}`

        return NextResponse.json({
            success: true,
            shareUrl,
            token,
        })
    } catch (err) {
        console.error('Share Create Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
