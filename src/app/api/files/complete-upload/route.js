import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { isMissingMigrationRpcError } from '@/utils/membership'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

        const body = await request.json().catch(() => ({}))
        const { fileId } = body || {}

        if (!fileId || typeof fileId !== 'string' || !UUID_REGEX.test(fileId)) {
            return NextResponse.json({ error: 'Valid fileId is required' }, { status: 400 })
        }

        const { data: fileRow, error: fetchError } = await supabase
            .from('files')
            .select('id, user_id, storage_path, file_name, mime_type, size_bytes, status')
            .eq('id', fileId)
            .eq('user_id', user.id)
            .single()

        if (fetchError || !fileRow) {
            return NextResponse.json({ error: 'File reservation not found' }, { status: 404 })
        }

        if (fileRow.status === 'active') {
            return NextResponse.json({
                success: true,
                file: {
                    id: fileRow.id,
                    storagePath: fileRow.storage_path,
                    fileName: fileRow.file_name,
                    sizeBytes: fileRow.size_bytes,
                    status: 'active',
                },
            })
        }

        if (fileRow.status !== 'pending') {
            return NextResponse.json({ error: 'Upload reservation is no longer pending' }, { status: 400 })
        }

        const lastSlash = fileRow.storage_path.lastIndexOf('/')
        const dirPath = fileRow.storage_path.slice(0, lastSlash)
        const objectName = fileRow.storage_path.slice(lastSlash + 1)

        const { data: storageItems, error: listError } = await supabase.storage
            .from('files')
            .list(dirPath, { search: objectName, limit: 100 })

        if (listError) {
            return NextResponse.json({ error: 'Failed to verify uploaded object in storage' }, { status: 500 })
        }

        const storedObject = storageItems?.find((item) => item.name === objectName && item.metadata)
        if (!storedObject) {
            const { error: releaseErr } = await supabase.rpc('release_storage_quota', {
                p_file_id: fileRow.id,
            })
            if (releaseErr && isMissingMigrationRpcError(releaseErr)) {
                await supabase.rpc('delete_user_file', {
                    p_user_id: user.id,
                    p_file_id: fileRow.id,
                })
            }
            return NextResponse.json(
                { error: 'UPLOAD_OBJECT_MISSING', message: 'Uploaded file was not found in storage.' },
                { status: 400 }
            )
        }

        const actualSizeBytes = Number(storedObject.metadata?.size ?? 0)
        const { data: commitData, error: commitError } = await supabase.rpc('complete_file_upload', {
            p_user_id: user.id,
            p_file_id: fileRow.id,
            p_actual_size_bytes: actualSizeBytes,
        })

        if (commitError) {
            return NextResponse.json({ error: commitError.message || 'Failed to finalize upload' }, { status: 500 })
        }

        const committed = Array.isArray(commitData) ? commitData[0] : commitData
        if (!committed?.ok) {
            if (committed?.error_code === 'SIZE_MISMATCH') {
                await supabase.storage.from('files').remove([fileRow.storage_path])
                return NextResponse.json(
                    {
                        error: 'FILE_SIZE_MISMATCH',
                        message: 'Uploaded object size does not match reserved quota; upload rolled back.',
                    },
                    { status: 400 }
                )
            }
            return NextResponse.json(
                { error: committed?.error_code || 'Upload verification failed' },
                { status: 400 }
            )
        }

        // Sync vault_items metadata ledger for folder/tag/star/trash UI compatibility
        await supabase.from('vault_items').upsert(
            {
                user_id: user.id,
                path: committed.storage_path,
                name: committed.file_name,
                is_folder: false,
                is_trashed: false,
                size_bytes: committed.size_bytes,
                mime_type: committed.mime_type,
            },
            { onConflict: 'user_id,path' }
        )

        return NextResponse.json({
            success: true,
            file: {
                id: fileRow.id,
                storagePath: committed.storage_path,
                fileName: committed.file_name,
                sizeBytes: committed.size_bytes,
                status: 'active',
            },
        })
    } catch (err) {
        console.error('Complete Upload Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
