'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { sanitizeSegment, validateUploadFile } from '@/utils/validation'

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
        (fileName, targetUserId = user?.id) => {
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
                let filesList = data.filter(
                    (item) => item.metadata && item.name !== '.emptyFolderPlaceholder'
                )

                if (view === 'starred') {
                    const byPath = metadataResult.byPath
                    filesList = filesList.filter((f) => Boolean(byPath[`${pathString}${f.name}`]?.is_starred))
                    foldersList = []
                }

                setFolders(foldersList)
                setFiles(filesList)
            }
        },
        [supabase, view, syncVaultMetadata, addToast]
    )

    useEffect(() => {
        const loadUser = async () => {
            const { data: { user: activeUser } } = await supabase.auth.getUser()
            if (activeUser) {
                setUser(activeUser)
                fetchFiles(activeUser.id, currentPath)
            }
        }
        loadUser()
    }, [supabase, currentPath, fetchFiles])

    const upsertVaultItem = async (fileName, patch, targetUserId = user?.id) => {
        if (!targetUserId) return false
        const fullPath = getObjectPath(fileName, targetUserId)
        const existing = vaultItemsByPath[fullPath] || {}
        const matchingFile = files.find((f) => f.name === fileName)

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
            addToast(`Error uploading ${validation.fileName}: ${uploadError.message || 'Upload failed'}`, 'error')
            return false
        }

        await supabase.from('vault_items').upsert(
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

        addToast(`Uploaded ${validation.fileName}`, 'success')
        return true
    }

    const uploadFileList = async (fileList) => {
        if (!user?.id || !fileList || fileList.length === 0) return
        setUploading(true)
        for (const file of fileList) {
            await processUpload(file)
        }
        setUploading(false)
        fetchFiles(user.id, currentPath)
    }

    const uploadDroppedItems = async (items) => {
        if (!user?.id || !items) return
        setUploading(true)
        const queue = []

        for (let i = 0; i < items.length; i++) {
            const item = items[i]
            if (item.kind === 'file') {
                const entry = item.webkitGetAsEntry?.()
                if (entry) {
                    const scanned = await scanEntry(entry)
                    queue.push(...scanned)
                }
            }
        }

        addToast(`Uploading ${queue.length} files...`, 'info')
        let successCount = 0
        for (const item of queue) {
            const ok = await processUpload(item.file, item.path)
            if (ok) successCount += 1
        }

        setUploading(false)
        fetchFiles(user.id, currentPath)
        if (successCount === queue.length && queue.length > 0) {
            addToast('All files uploaded successfully!', 'success')
        } else if (successCount > 0) {
            addToast(`Uploaded ${successCount} of ${queue.length} files.`, 'info')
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
            addToast(`Error creating folder: ${error.message}`, 'error')
            return false
        }

        addToast('Folder created successfully!', 'success')
        fetchFiles(user.id, currentPath)
        return true
    }

    const downloadFile = async (fileName) => {
        if (!user?.id) return
        const { data, error } = await supabase.storage
            .from('files')
            .download(getObjectPath(fileName))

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

    const deleteFile = async (fileName) => {
        if (!user?.id) return false
        if (view === 'trash') {
            const trashPath = `${user.id}/.trash/${fileName}`
            const { error } = await supabase.storage.from('files').remove([trashPath])
            if (error) {
                addToast(`Failed to permanently delete ${fileName}`, 'error')
                return false
            }
            await supabase.from('vault_items').delete().eq('user_id', user.id).eq('path', trashPath)
            addToast(`Permanently deleted ${fileName}`, 'info')
            fetchFiles(user.id, [])
            return true
        }

        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const originalPath = `${user.id}/${pathString}${fileName}`
        const trashFileName = `${Date.now()}-${fileName}`
        const trashPath = `${user.id}/.trash/${trashFileName}`

        const { error } = await supabase.storage.from('files').move(originalPath, trashPath)
        if (error) {
            addToast(`Error moving ${fileName} to Trash`, 'error')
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
            const matchingFile = files.find((f) => f.name === fileName)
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

        addToast(`Moved ${fileName} to Trash`, 'info')
        fetchFiles(user.id, currentPath)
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
            addToast(`Failed to restore ${fileName}`, 'error')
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
        fetchFiles(user.id, [])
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
        fetchFiles(user.id, currentPath)
        return true
    }

    const collectFolderPaths = async (prefix) => {
        const { data, error } = await supabase.storage.from('files').list(prefix, { limit: 1000 })
        if (error || !data) return []
        const paths = []
        for (const item of data) {
            const itemPath = `${prefix}${item.name}`
            if (item.metadata) {
                paths.push(itemPath)
            } else {
                const nested = await collectFolderPaths(`${itemPath}/`)
                paths.push(...nested)
            }
        }
        return paths
    }

    const deleteFolder = async (folderName) => {
        if (!user?.id) return
        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const folderPrefix = `${user.id}/${pathString}${folderName}/`
        const objectPaths = await collectFolderPaths(folderPrefix)

        if (objectPaths.length > 0) {
            const { error } = await supabase.storage.from('files').remove(objectPaths)
            if (error) {
                addToast(`Failed to delete folder ${folderName}`, 'error')
                return
            }
        }

        await supabase
            .from('vault_items')
            .delete()
            .eq('user_id', user.id)
            .like('path', `${folderPrefix}%`)

        addToast(`Deleted folder ${folderName}`, 'info')
        fetchFiles(user.id, currentPath)
    }

    const renameFile = async (oldName, newName) => {
        if (!user?.id) return null
        const check = sanitizeSegment(newName)
        if (!check.valid) {
            addToast(check.error, 'error')
            return null
        }

        const pathString = currentPath.length > 0 ? `${currentPath.join('/')}/` : ''
        const oldPath = `${user.id}/${pathString}${oldName}`
        const newPath = `${user.id}/${pathString}${check.value}`

        const { error } = await supabase.storage.from('files').move(oldPath, newPath)
        if (error) {
            addToast(`Failed to rename ${oldName}: ${error.message}`, 'error')
            return null
        }

        const existing = vaultItemsByPath[oldPath]
        if (existing) {
            await supabase
                .from('vault_items')
                .update({ path: newPath, name: check.value })
                .eq('id', existing.id)
        }

        addToast(`Renamed ${oldName} to ${check.value}`, 'success')
        fetchFiles(user.id, currentPath)
        return check.value
    }

    const toggleStar = async (fileName) => {
        const fullPath = getObjectPath(fileName)
        const nextStarred = !Boolean(vaultItemsByPath[fullPath]?.is_starred)
        const ok = await upsertVaultItem(fileName, { is_starred: nextStarred })
        if (ok) {
            addToast(nextStarred ? `Starred ${fileName}` : `Unstarred ${fileName}`, 'info')
        }
    }

    const setFileTag = async (fileName, tagLabel) => {
        const fullPath = getObjectPath(fileName)
        const currentTag = vaultItemsByPath[fullPath]?.tag || null
        const nextTag = currentTag === tagLabel ? null : tagLabel
        const ok = await upsertVaultItem(fileName, { tag: nextTag })
        if (ok) {
            addToast(nextTag ? `Tagged ${fileName} as ${nextTag}` : `Removed tag from ${fileName}`, 'info')
        }
    }

    const batchStar = async (fileNames) => {
        for (const fileName of fileNames) {
            await upsertVaultItem(fileName, { is_starred: true })
        }
        addToast(`Starred ${fileNames.length} files`, 'success')
    }

    const getSignedPreviewUrl = async (fileName) => {
        if (!user?.id || !fileName) return null
        const { data } = await supabase.storage
            .from('files')
            .createSignedUrl(getObjectPath(fileName), 300)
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
