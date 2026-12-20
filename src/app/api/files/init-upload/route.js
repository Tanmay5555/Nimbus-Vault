import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/utils/supabase/server'
import { validateFileName, sanitizeSegment } from '@/utils/validation'
import { checkRateLimit } from '@/utils/rate-limit'
import { fetchEffectiveMembership, isMissingMigrationRpcError } from '@/utils/membership'

function getStorageClientForSignedUpload(userClient) {
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
        try {
            return createAdminClient()
        } catch {
            return userClient
        }
    }
    return userClient
}

function formatSignedUploadError(signedError) {
    const raw = signedError?.message || 'Failed to create signed upload URL'
    if (/row-level security/i.test(raw)) {
        return 'Storage upload blocked by Supabase Row-Level Security (RLS). Run supabase/schema.sql in your Supabase SQL Editor to enable policies on the "files" bucket.'
    }
    return raw
}

function sanitizeFolderPrefix(folderPath) {
    if (typeof folderPath !== 'string' || !folderPath.trim()) return ''
    const segments = folderPath.split('/').map((s) => s.trim()).filter(Boolean)
    const cleanSegments = []
    for (const seg of segments) {
        const check = sanitizeSegment(seg)
        if (!check.valid || check.value === '.trash' || check.value === 'avatars') {
            return null
        }
        cleanSegments.push(check.value)
    }
    return cleanSegments.join('/')
}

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

        const rate = await checkRateLimit(`init-upload:${user.id}`, {
            maxHits: 60,
            windowSeconds: 60,
        })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many upload requests. Please try again shortly.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
        }

        const body = await request.json().catch(() => ({}))
        const { fileName, mimeType, sizeBytes, folderPath } = body || {}

        const nameCheck = validateFileName(fileName)
        if (!nameCheck.valid) {
            return NextResponse.json({ error: nameCheck.error }, { status: 400 })
        }

        if (
            typeof sizeBytes !== 'number' ||
            !Number.isFinite(sizeBytes) ||
            !Number.isInteger(sizeBytes) ||
            sizeBytes <= 0
        ) {
            return NextResponse.json({ error: 'sizeBytes must be a positive integer.' }, { status: 400 })
        }

        const safeFolderPrefix = sanitizeFolderPrefix(folderPath)
        if (safeFolderPrefix === null) {
            return NextResponse.json({ error: 'Invalid folder path.' }, { status: 400 })
        }

        const membership = await fetchEffectiveMembership(supabase, user.id)
        const { rules } = membership

        if (sizeBytes > rules.maxFileSizeBytes) {
            return NextResponse.json(
                {
                    error: 'FILE_TOO_LARGE_FOR_TIER',
                    message: `File exceeds your ${rules.name} single-file limit.`,
                    maxFileSizeBytes: rules.maxFileSizeBytes,
                },
                { status: 403 }
            )
        }

        const safeMimeType =
            typeof mimeType === 'string' && mimeType.trim()
                ? mimeType.trim().slice(0, 128)
                : 'application/octet-stream'

        const { data: reserveData, error: reserveError } = await supabase.rpc(
            'reserve_storage_quota',
            {
                p_user_id: user.id,
                p_file_name: nameCheck.fileName,
                p_mime_type: safeMimeType,
                p_size_bytes: sizeBytes,
                p_max_single_file_bytes: rules.maxFileSizeBytes,
                p_folder_prefix: safeFolderPrefix,
            }
        )

        // Fallback when SQL migration has not been applied yet on Supabase
        if (reserveError && isMissingMigrationRpcError(reserveError)) {
            if (membership.storageUsedBytes + sizeBytes > membership.storageLimitBytes) {
                return NextResponse.json(
                    {
                        error: 'STORAGE_QUOTA_EXCEEDED',
                        message: 'Insufficient storage quota for this upload.',
                    },
                    { status: 403 }
                )
            }

            const folderPart = safeFolderPrefix ? `${safeFolderPrefix}/` : ''
            const fallbackPath = `${user.id}/${folderPart}${nameCheck.fileName}`
            const storageClient = getStorageClientForSignedUpload(supabase)
            const { data: signedData, error: signedError } = await storageClient.storage
                .from('files')
                .createSignedUploadUrl(fallbackPath)

            if (signedError || !signedData?.signedUrl) {
                return NextResponse.json(
                    { error: formatSignedUploadError(signedError) },
                    { status: /row-level security/i.test(signedError?.message || '') ? 403 : 500 }
                )
            }

            return NextResponse.json({
                fileId: crypto.randomUUID(),
                signedUrl: signedData.signedUrl,
                token: signedData.token,
                storagePath: fallbackPath,
                fallbackMode: true,
            })
        }

        if (reserveError) {
            const msg = reserveError.message || ''
            if (msg.includes('FILE_TOO_LARGE_FOR_TIER')) {
                return NextResponse.json(
                    {
                        error: 'FILE_TOO_LARGE_FOR_TIER',
                        message: `File exceeds your ${rules.name} single-file limit.`,
                    },
                    { status: 403 }
                )
            }
            if (msg.includes('STORAGE_QUOTA_EXCEEDED')) {
                return NextResponse.json(
                    {
                        error: 'STORAGE_QUOTA_EXCEEDED',
                        message: 'Insufficient storage quota for this upload.',
                    },
                    { status: 403 }
                )
            }
            return NextResponse.json(
                { error: msg || 'Failed to reserve storage quota' },
                { status: 500 }
            )
        }

        const reserved = Array.isArray(reserveData) ? reserveData[0] : reserveData
        if (!reserved?.file_id || !reserved?.storage_path) {
            return NextResponse.json({ error: 'Invalid quota reservation response' }, { status: 500 })
        }

        const storageClient = getStorageClientForSignedUpload(supabase)
        const { data: signedData, error: signedError } = await storageClient.storage
            .from('files')
            .createSignedUploadUrl(reserved.storage_path)

        if (signedError || !signedData?.signedUrl) {
            await supabase.rpc('delete_user_file', {
                p_user_id: user.id,
                p_file_id: reserved.file_id,
            })
            return NextResponse.json(
                { error: formatSignedUploadError(signedError) },
                { status: /row-level security/i.test(signedError?.message || '') ? 403 : 500 }
            )
        }

        return NextResponse.json({
            fileId: reserved.file_id,
            signedUrl: signedData.signedUrl,
            token: signedData.token,
            storagePath: reserved.storage_path,
            fallbackMode: false,
        })
    } catch (err) {
        console.error('Init Upload Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
