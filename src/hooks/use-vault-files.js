'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { sanitizeSegment, validateFileName, validateUploadFile } from '@/utils/validation'

function escapeLikePattern(value) {
    return value.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

function isAlreadyExistsError(error) {
    const msg = error?.message || ''
    return error?.statusCode === '409' || error?.status === 409 || /already exists/i.test(msg)
}

async function readAllDirectoryEntries(dirReader) {
    const entries = []
    while (true) {
        const batch = await new Promise((resolve, reject) => {
            dirReader.readEntries(resolve, reject)
        })
        if (!batch || batch.length === 0) break
        entries.push(...batch)
    }
    return entries
}

async function scanEntry(entry) {
    if (entry.isFile) {
        return new Promise((resolve) => {
            entry.file((file) => resolve([{ file, path: '' }]))
        })
    }
    if (entry.isDirectory) {
        const folderCheck = sanitizeSegment(entry.name)
        if (!folderCheck.valid) return []
        const dirReader = entry.createReader()
        const entries = await readAllDirectoryEntries(dirReader)
        const results = []
        for (const childEntry of entries) {
            const childFiles = await scanEntry(childEntry)
            for (const item of childFiles) {
                results.push({
                    file: item.file,
                    path: `${folderCheck.value}/${item.path}`,
                })
            }
        }
        return results
    }
    return []
}

function mapVaultItemToFile(item) {
    return {
        id: item.id,
        name: item.name,
        fullPath: item.path,
        created_at: item.created_at,
        metadata: {
            size: item.size_bytes ?? 0,
            mimetype: item.mime_type ?? null,
        },
    }
}

export function useVaultFiles({ view, addToast }) {
    const [supabase] = useState(() => createClient())
    const [user, setUser] = useState(null)
    const [files, setFiles] = useState([])
    const [folders, setFolders] = useState([])
    const [currentPath, setCurrentPath] = useState([])
    const [vaultItemsByPath, setVaultItemsByPath] = useState({})
    const [allVaultFiles, setAllVaultFiles] = useState([])
    const [uploading, setUploading] = useState(false)

    const getObjectPath = useCallback(
        (fileOrName, targetUserId = user?.id) => {
            if (fileOrName && typeof fileOrName === 'object' && fileOrName.fullPath) {
                return fileOrName.fullPath
            }
            const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || ''
            if (!targetUserId) return fileName
            if (view === 'trash') return `${targetUserId}/.trash/${fileName}`
            const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
            return `${targetUserId}/${pathString}${fileName}`
        },
        [user, view, currentPath]
    )

    const syncVaultMetadata = useCallback(
        async (userId) => {
            const { data, error } = await supabase
                .from('vault_items')
                .select('*')
                .eq('user_id', userId)

            if (error || !Array.isArray(data)) {
                return { byPath: {}, active: [] }
            }

            const byPath = {}
            const active = []
            for (const item of data) {
                byPath[item.path] = item
                if (!item.is_trashed && !item.is_folder) {
                    active.push(item)
                }
            }
            setVaultItemsByPath(byPath)
            setAllVaultFiles(active)
            return { byPath, active }
        },
        [supabase]
    )

    const fetchFiles = useCallback(
        async (userId, path) => {
            if (view === 'starred' || view === 'recent') {
                const metadataResult = await syncVaultMetadata(userId)
                if (view === 'starred') {
                    const starredList = metadataResult.active
                        .filter((item) => Boolean(item.is_starred))
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map(mapVaultItemToFile)
                    setFolders([])
                    setFiles(starredList)
                    return
                }

                if (metadataResult.active.length > 0) {
                    const recentList = [...metadataResult.active]
                        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                        .map(mapVaultItemToFile)
                    setFolders([])
                    setFiles(recentList)
                    return
                }
            }

            let pathString = path.length > 0 ? `${userId}/${path.join('/')}/` : `${userId}/`
            if (view === 'trash') {
                pathString = `${userId}/.trash/`
            }

            const [{ data, error }, metadataResult] = await Promise.all([
                supabase.storage.from('files').list(pathString, {
                    limit: 1000,
                    offset: 0,
                    sortBy: {
                        column: view === 'recent' ? 'created_at' : 'name',
                        order: view === 'recent' ? 'desc' : 'asc',
                    },
                }),
                syncVaultMetadata(userId),
            ])

            if (error) {
                addToast(`Failed to load files: ${error.message}`, 'error')
                return
            }

            if (data) {
                let foldersList = data.filter(
                    (item) => !item.metadata && item.name !== '.trash' && item.name !== 'avatars'
                )
                let filesList = data
                    .filter((item) => item.metadata && item.name !== '.emptyFolderPlaceholder')
                    .map((item) => ({
                        ...item,
                        fullPath: `${pathString}${item.name}`,
                    }))

                if (view === 'starred') {
                    const byPath = metadataResult.byPath
                    filesList = filesList.filter((f) => Boolean(byPath[f.fullPath]?.is_starred))
                    foldersList = []
                }

                setFolders(foldersList)
                setFiles(filesList)
            }
        },
        [supabase, view, syncVaultMetadata, addToast]
    )

    useEffect(() => {
        let cancelled = false
        const loadUser = async () => {
            try {
                const { data: { user: activeUser }, error } = await supabase.auth.getUser()
                if (cancelled) return
                if (error && !/Auth session missing/i.test(error.message || '')) {
                    addToast(`Session check failed: ${error.message}`, 'error')
                }
                if (activeUser) {
                    setUser(activeUser)
                    await fetchFiles(activeUser.id, currentPath)
                }
            } catch {
                if (!cancelled) {
                    addToast('Unable to reach authentication server. Please check your connection.', 'error')
                }
            }
        }
        loadUser()
        return () => {
            cancelled = true
        }
    }, [supabase, currentPath, fetchFiles, addToast])

    const upsertVaultItem = async (fileOrName, patch, targetUserId = user?.id) => {
        if (!targetUserId) return false
        const fullPath = getObjectPath(fileOrName, targetUserId)
        const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || fullPath.split('/').pop()
        const existing = vaultItemsByPath[fullPath] || {}
        const matchingFile = files.find((f) => getObjectPath(f, targetUserId) === fullPath || f.name === fileName)

        const payload = {
            user_id: targetUserId,
            path: fullPath,
            name: fileName,
            is_folder: false,
            is_trashed: view === 'trash',
            size_bytes: existing.size_bytes ?? matchingFile?.metadata?.size ?? 0,
            mime_type: existing.mime_type ?? matchingFile?.metadata?.mimetype ?? null,
            is_starred: existing.is_starred ?? false,
            tag: existing.tag ?? null,
            ...patch,
        }

        const { data, error } = await supabase
            .from('vault_items')
            .upsert(payload, { onConflict: 'user_id,path' })
            .select()
            .single()

        if (error) {
            addToast(`Metadata sync error: ${error.message}`, 'error')
            return false
        }

        setVaultItemsByPath((prev) => ({ ...prev, [data.path]: data }))
        return true
    }

    const processUpload = async (file, relativePath = '') => {
        if (!user?.id) return false
        const validation = validateUploadFile(file)
        if (!validation.valid) {
            addToast(validation.error, 'error')
            return false
        }

        try {
            const quotaRes = await fetch('/api/files/upload-check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fileName: validation.fileName,
                    fileSize: file.size || 0,
                }),
            })
            if (!quotaRes.ok) {
                const quotaData = await quotaRes.json().catch(() => ({}))
                addToast(quotaData.error || 'Upload blocked by quota or validation policy.', 'error')
                return false
            }
        } catch {
            addToast('Unable to verify storage quota with the server.', 'error')
            return false
        }

        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const filePath = `${user.id}/${pathString}${relativePath}${validation.fileName}`

        const { error: uploadError } = await supabase.storage
            .from('files')
            .upload(filePath, file)

        if (uploadError) {
            if (isAlreadyExistsError(uploadError)) {
                addToast(`"${validation.fileName}" already exists in this folder.`, 'error')
            } else {
                addToast(`Error uploading ${validation.fileName}: ${uploadError.message || 'Upload failed'}`, 'error')
            }
            return false
        }

        const { error: metaError } = await supabase.from('vault_items').upsert(
            {
                user_id: user.id,
                path: filePath,
                name: validation.fileName,
                is_folder: false,
                is_trashed: false,
                size_bytes: file.size || 0,
                mime_type: file.type || null,
            },
            { onConflict: 'user_id,path' }
        )

        if (metaError) {
            await supabase.storage.from('files').remove([filePath])
            addToast(`Upload aborted: could not record metadata (${metaError.message})`, 'error')
            return false
        }

        addToast(`Uploaded ${validation.fileName}`, 'success')
        return true
    }

    const uploadFileList = async (fileList) => {
        if (!user?.id || !fileList || fileList.length === 0) return
        setUploading(true)
        try {
            for (const file of fileList) {
                await processUpload(file)
            }
            await fetchFiles(user.id, currentPath)
        } finally {
            setUploading(false)
        }
    }

    const uploadDroppedItems = async (items, fallbackFiles = null) => {
        if (!user?.id) return
        setUploading(true)
        try {
            const queue = []

            if (items && items.length > 0) {
                for (let i = 0; i < items.length; i++) {
                    const item = items[i]
                    if (item.kind === 'file') {
                        const entry = item.webkitGetAsEntry?.()
                        if (entry) {
                            const scanned = await scanEntry(entry)
                            queue.push(...scanned)
                        } else {
                            const rawFile = item.getAsFile?.()
                            if (rawFile) queue.push({ file: rawFile, path: '' })
                        }
                    }
                }
            } else if (fallbackFiles && fallbackFiles.length > 0) {
                for (const file of fallbackFiles) {
                    queue.push({ file, path: '' })
                }
            }

            if (queue.length === 0) return

            addToast(`Uploading ${queue.length} file${queue.length > 1 ? 's' : ''}...`, 'info')
            let successCount = 0
            for (const item of queue) {
                const ok = await processUpload(item.file, item.path)
                if (ok) successCount += 1
            }

            await fetchFiles(user.id, currentPath)
            if (successCount === queue.length && queue.length > 0) {
                addToast('All files uploaded successfully!', 'success')
            } else if (successCount > 0) {
                addToast(`Uploaded ${successCount} of ${queue.length} files.`, 'info')
            }
        } finally {
            setUploading(false)
        }
    }

    const createFolder = async (folderName) => {
        if (!user?.id) return false
        const folderCheck = sanitizeSegment(folderName)
        if (!folderCheck.valid) {
            addToast(folderCheck.error, 'error')
            return false
        }

        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const filePath = `${user.id}/${pathString}${folderCheck.value}/.emptyFolderPlaceholder`
        const dummyFile = new File([''], '.emptyFolderPlaceholder')

        const { error } = await supabase.storage.from('files').upload(filePath, dummyFile)
        if (error) {
            if (isAlreadyExistsError(error)) {
                addToast(`A folder named "${folderCheck.value}" already exists here.`, 'error')
            } else {
                addToast(`Error creating folder: ${error.message}`, 'error')
            }
            return false
        }

        addToast('Folder created successfully!', 'success')
        await fetchFiles(user.id, currentPath)
        return true
    }

    const downloadFile = async (fileOrName) => {
        if (!user?.id) return
        const objectPath = getObjectPath(fileOrName)
        const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || objectPath.split('/').pop()
        const { data, error } = await supabase.storage
            .from('files')
            .download(objectPath)

        if (error) {
            addToast(`Download error: ${error.message}`, 'error')
            return
        }

        const url = URL.createObjectURL(data)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
        addToast(`Downloading ${fileName}`, 'info')
    }

    const deleteFile = async (fileOrName) => {
        if (!user?.id) return false
        const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || ''
        if (view === 'trash') {
            const trashPath = `${user.id}/.trash/${fileName}`
            const { error } = await supabase.storage.from('files').remove([trashPath])
            if (error) {
                addToast(`Failed to permanently delete ${fileName}`, 'error')
                return false
            }
            await supabase.from('vault_items').delete().eq('user_id', user.id).eq('path', trashPath)
            addToast(`Permanently deleted ${fileName}`, 'info')
            await fetchFiles(user.id, [])
            return true
        }

        const originalPath = getObjectPath(fileOrName)
        const baseName = originalPath.split('/').pop() || fileName
        const trashFileName = `${Date.now()}-${baseName}`
        const trashPath = `${user.id}/.trash/${trashFileName}`

        const { error } = await supabase.storage.from('files').move(originalPath, trashPath)
        if (error) {
            addToast(`Error moving ${baseName} to Trash`, 'error')
            return false
        }

        const existing = vaultItemsByPath[originalPath]
        if (existing) {
            await supabase
                .from('vault_items')
                .update({
                    path: trashPath,
                    name: trashFileName,
                    original_path: originalPath,
                    is_trashed: true,
                    trashed_at: new Date().toISOString(),
                })
                .eq('id', existing.id)
        } else {
            const matchingFile = files.find((f) => getObjectPath(f) === originalPath || f.name === baseName)
            await supabase.from('vault_items').upsert(
                {
                    user_id: user.id,
                    path: trashPath,
                    name: trashFileName,
                    original_path: originalPath,
                    is_trashed: true,
                    trashed_at: new Date().toISOString(),
                    size_bytes: matchingFile?.metadata?.size ?? 0,
                    mime_type: matchingFile?.metadata?.mimetype ?? null,
                },
                { onConflict: 'user_id,path' }
            )
        }

        await supabase.from('file_shares').delete().eq('user_id', user.id).eq('file_path', originalPath)

        addToast(`Moved ${baseName} to Trash`, 'info')
        await fetchFiles(user.id, currentPath)
        return true
    }

    const restoreFile = async (fileName) => {
        if (!user?.id) return
        const trashPath = `${user.id}/.trash/${fileName}`
        const meta = vaultItemsByPath[trashPath]
        const fallbackName = fileName.replace(/^\d+-/, '')
        const restorePath = meta?.original_path || `${user.id}/${fallbackName}`

        const { error } = await supabase.storage.from('files').move(trashPath, restorePath)
        if (error) {
            if (isAlreadyExistsError(error)) {
                addToast('A file with that name already exists at the original location.', 'error')
            } else {
                addToast(`Failed to restore ${fileName}`, 'error')
            }
            return
        }

        if (meta) {
            await supabase
                .from('vault_items')
                .update({
                    path: restorePath,
                    name: restorePath.split('/').pop(),
                    original_path: null,
                    is_trashed: false,
                    trashed_at: null,
                })
                .eq('id', meta.id)
        }

        addToast(`Restored ${restorePath.split('/').pop()}`, 'success')
        await fetchFiles(user.id, [])
    }

    const emptyTrash = async () => {
        if (!user?.id) return false
        const { data: trashItems, error: listErr } = await supabase.storage
            .from('files')
            .list(`${user.id}/.trash/`, { limit: 1000 })

        if (listErr) {
            addToast('Failed to inspect Trash', 'error')
            return false
        }

        const paths = (trashItems || [])
            .filter((item) => item.metadata)
            .map((item) => `${user.id}/.trash/${item.name}`)

        if (paths.length === 0) {
            addToast('Trash is already empty', 'info')
            return true
        }

        const { error: removeErr } = await supabase.storage.from('files').remove(paths)
        if (removeErr) {
            addToast(`Failed to empty Trash: ${removeErr.message}`, 'error')
            return false
        }

        await supabase
            .from('vault_items')
            .delete()
            .eq('user_id', user.id)
            .eq('is_trashed', true)

        addToast(`Permanently purged ${paths.length} file(s) from Trash`, 'success')
        await fetchFiles(user.id, currentPath)
        return true
    }

    const collectFolderPaths = async (prefix) => {
        const paths = []
        let offset = 0
        const limit = 1000

        while (true) {
            const { data, error } = await supabase.storage.from('files').list(prefix, { limit, offset })
            if (error) {
                return { paths: [], error }
            }
            if (!data || data.length === 0) break

            for (const item of data) {
                const itemPath = `${prefix}${item.name}`
                if (item.metadata) {
                    paths.push(itemPath)
                } else {
                    const nested = await collectFolderPaths(`${itemPath}/`)
                    if (nested.error) return nested
                    paths.push(...nested.paths)
                }
            }

            if (data.length < limit) break
            offset += limit
        }

        return { paths, error: null }
    }

    const deleteFolder = async (folderName) => {
        if (!user?.id) return
        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const folderPrefix = `${user.id}/${pathString}${folderName}/`
        const { paths: objectPaths, error: scanError } = await collectFolderPaths(folderPrefix)

        if (scanError) {
            addToast(`Failed to inspect folder ${folderName}: ${scanError.message}`, 'error')
            return
        }

        if (objectPaths.length > 0) {
            const { error } = await supabase.storage.from('files').remove(objectPaths)
            if (error) {
                addToast(`Failed to delete folder ${folderName}: ${error.message}`, 'error')
                return
            }
        }

        const escapedPrefix = escapeLikePattern(folderPrefix)
        const { error: metaDeleteErr } = await supabase
            .from('vault_items')
            .delete()
            .eq('user_id', user.id)
            .like('path', `${escapedPrefix}%`)

        if (metaDeleteErr) {
            addToast(`Folder files removed, but metadata cleanup failed: ${metaDeleteErr.message}`, 'error')
        }

        await supabase
            .from('file_shares')
            .delete()
            .eq('user_id', user.id)
            .like('file_path', `${escapedPrefix}%`)

        addToast(`Deleted folder ${folderName}`, 'info')
        await fetchFiles(user.id, currentPath)
    }

    const renameFile = async (fileOrOldName, newName) => {
        if (!user?.id) return null
        const check = validateFileName(newName)
        if (!check.valid) {
            addToast(check.error, 'error')
            return null
        }

        const oldPath = getObjectPath(fileOrOldName)
        const oldName = typeof fileOrOldName === 'string' ? fileOrOldName : fileOrOldName?.name || oldPath.split('/').pop()
        const parentPrefix = oldPath.slice(0, oldPath.lastIndexOf('/') + 1)
        const newPath = `${parentPrefix}${check.fileName}`

        if (oldPath === newPath) {
            return check.fileName
        }

        const { error } = await supabase.storage.from('files').move(oldPath, newPath)
        if (error) {
            if (isAlreadyExistsError(error)) {
                addToast(`A file named "${check.fileName}" already exists here.`, 'error')
            } else {
                addToast(`Failed to rename ${oldName}: ${error.message}`, 'error')
            }
            return null
        }

        const existing = vaultItemsByPath[oldPath]
        if (existing) {
            const { error: updateErr } = await supabase
                .from('vault_items')
                .update({ path: newPath, name: check.fileName })
                .eq('id', existing.id)
            if (updateErr) {
                addToast(`Renamed file, but failed to sync metadata: ${updateErr.message}`, 'error')
            }
        }

        await supabase
            .from('file_shares')
            .update({ file_path: newPath })
            .eq('user_id', user.id)
            .eq('file_path', oldPath)

        addToast(`Renamed ${oldName} to ${check.fileName}`, 'success')
        await fetchFiles(user.id, currentPath)
        return check.fileName
    }

    const toggleStar = async (fileOrName) => {
        const fullPath = getObjectPath(fileOrName)
        const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || fullPath.split('/').pop()
        const nextStarred = !Boolean(vaultItemsByPath[fullPath]?.is_starred)
        const ok = await upsertVaultItem(fileOrName, { is_starred: nextStarred })
        if (ok) {
            addToast(nextStarred ? `Starred ${fileName}` : `Unstarred ${fileName}`, 'info')
        }
    }

    const setFileTag = async (fileOrName, tagLabel) => {
        const fullPath = getObjectPath(fileOrName)
        const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || fullPath.split('/').pop()
        const currentTag = vaultItemsByPath[fullPath]?.tag || null
        const nextTag = currentTag === tagLabel ? null : tagLabel
        const ok = await upsertVaultItem(fileOrName, { tag: nextTag })
        if (ok) {
            addToast(nextTag ? `Tagged ${fileName} as ${nextTag}` : `Removed tag from ${fileName}`, 'info')
        }
    }

    const batchStar = async (selectedFileObjectsOrNames) => {
        for (const item of selectedFileObjectsOrNames) {
            await upsertVaultItem(item, { is_starred: true })
        }
        addToast(`Starred ${selectedFileObjectsOrNames.length} files`, 'success')
    }

    const getSignedPreviewUrl = async (fileOrName) => {
        if (!user?.id || !fileOrName) return null
        const objectPath = getObjectPath(fileOrName)
        const { data } = await supabase.storage
            .from('files')
            .createSignedUrl(objectPath, 300)
        return data?.signedUrl || null
    }

    const signOut = async () => {
        await supabase.auth.signOut()
    }

    return {
        user,
        files,
        folders,
        currentPath,
        setCurrentPath,
        vaultItemsByPath,
        allVaultFiles,
        uploading,
        getObjectPath,
        uploadFileList,
        uploadDroppedItems,
        createFolder,
        downloadFile,
        deleteFile,
        restoreFile,
        emptyTrash,
        deleteFolder,
        renameFile,
        toggleStar,
        setFileTag,
        batchStar,
        getSignedPreviewUrl,
        signOut,
    }
}
