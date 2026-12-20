import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/utils/supabase/server'
import { isMissingMigrationRpcError } from '@/utils/membership'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function DELETE(request, { params }) {
    try {
        const supabase = await createClient()
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { fileId } = await params
        if (!fileId || typeof fileId !== 'string' || !UUID_REGEX.test(fileId)) {
            return NextResponse.json({ error: 'Valid fileId is required' }, { status: 400 })
        }

        let { data, error } = await supabase.rpc('delete_file_atomic', {
            p_user_id: user.id,
            p_file_id: fileId,
        })

        if (error && isMissingMigrationRpcError(error)) {
            const legacy = await supabase.rpc('delete_user_file', {
                p_user_id: user.id,
                p_file_id: fileId,
            })
            data = legacy.data
            error = legacy.error
        }

        if (error) {
            return NextResponse.json({ error: error.message || 'Failed to delete file' }, { status: 500 })
        }

        const result = Array.isArray(data) ? data[0] : data
        if (!result?.deleted || !result?.storage_path) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 })
        }

        const { error: storageErr } = await supabase.storage
            .from('files')
            .remove([result.storage_path])

        if (storageErr) {
            console.error('Storage delete warning (will retry via outbox):', storageErr)
        } else if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                const admin = createAdminClient()
                await admin
                    .from('storage_delete_queue')
                    .delete()
                    .eq('storage_path', result.storage_path)
            } catch {
                // Non-fatal: outbox worker will clean up idempotently
            }
        }

        await Promise.all([
            supabase
                .from('vault_items')
                .delete()
                .eq('user_id', user.id)
                .eq('path', result.storage_path),
            supabase
                .from('file_shares')
                .delete()
                .eq('user_id', user.id)
                .eq('file_path', result.storage_path),
        ])

        return NextResponse.json({
            success: true,
            releasedBytes: Number(result.released_bytes || 0),
            storagePath: result.storage_path,
        })
    } catch (err) {
        console.error('Delete File Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
