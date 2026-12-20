'use client'

import {
    CheckSquare,
    Square,
    Star,
    Eye,
    DownloadIcon,
    Share2Icon,
    Trash2Icon,
    RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { formatFileSize, TAG_OPTIONS } from '@/utils/format'
import { getFileIconAndColor } from '@/components/dashboard/file-style'

function getFolderDisplayLabel(fullPath, fallbackLabel) {
    if (!fullPath || typeof fullPath !== 'string') return fallbackLabel
    const parts = fullPath.split('/')
    if (parts.length <= 2) return 'Root'
    return parts.slice(1, -1).join(' / ')
}

export function FileList({
    files,
    view,
    currentPath = [],
    selectedFiles,
    toggleSelectFile,
    toggleSelectAll,
    getObjectPath,
    vaultItemsByPath,
    onToggleStar,
    onInspect,
    onDownload,
    onShare,
    onDelete,
    onRestore,
}) {
    const defaultFolderLabel = currentPath.length > 0 ? currentPath[currentPath.length - 1] : 'Root'

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden animate-fade-in-up">
            <div className="overflow-x-auto">
                <table className="w-full text-[13px] text-left">
                    <thead className="bg-[#FAFBFC] dark:bg-slate-800/50 text-slate-400 font-medium text-[11px] border-b border-slate-100 dark:border-slate-800">
                        <tr>
                            <th className="px-4 py-3 w-10 text-center">
                                <button onClick={() => toggleSelectAll(files)} aria-label="Select all files">
                                    <Square className="w-3.5 h-3.5 opacity-50 hover:opacity-100" />
                                </button>
                            </th>
                            <th className="px-4 py-3 font-medium">Name</th>
                            <th className="px-4 py-3 font-medium hidden sm:table-cell">Folder</th>
                            <th className="px-4 py-3 font-medium hidden md:table-cell">Size</th>
                            <th className="px-4 py-3 font-medium hidden md:table-cell">Modified</th>
                            <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {files.map((file) => {
                            const style = getFileIconAndColor(file.name)
                            const fullPath = getObjectPath(file)
                            const meta = vaultItemsByPath[fullPath]
                            const isStarred = Boolean(meta?.is_starred)
                            const selectionKey = fullPath || file.name
                            const isSelected = selectedFiles.includes(selectionKey)
                            const fileTag = meta?.tag || null
                            const tagConfig = TAG_OPTIONS.find((t) => t.name === fileTag)
                            const folderLabel = view === 'trash'
                                ? 'Trash'
                                : getFolderDisplayLabel(file.fullPath || fullPath, defaultFolderLabel)

                            return (
                                <tr
                                    key={file.id || fullPath || file.name}
                                    className={cn(
                                        'hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group',
                                        isSelected && 'bg-blue-50/60 dark:bg-blue-950/30'
                                    )}
                                >
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => toggleSelectFile(selectionKey)}>
                                            {isSelected ? (
                                                <CheckSquare className="w-4 h-4 text-[#2563EB]" />
                                            ) : (
                                                <Square className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-400" />
                                            )}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 cursor-pointer" onClick={() => onInspect(file)}>
                                        <div className="flex items-center gap-3 min-w-0">
                                            {style.icon}
                                            <div className="min-w-0">
                                                <span className="font-medium text-slate-800 dark:text-slate-100 block truncate max-w-[220px] sm:max-w-[320px]">
                                                    {file.name}
                                                </span>
                                                {fileTag && (
                                                    <span className={cn('inline-block mt-0.5 px-1.5 py-0 rounded text-[10px] font-medium border', tagConfig?.pillClass)}>
                                                        {fileTag}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden sm:table-cell truncate max-w-[140px]">
                                        {folderLabel}
                                    </td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden md:table-cell tabular-nums">
                                        {formatFileSize(file.metadata?.size)}
                                    </td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden md:table-cell">
                                        {file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Today'}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-0.5">
                                            {view !== 'trash' ? (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className={cn(
                                                            'h-7 w-7 rounded-lg text-slate-400 hover:text-amber-500',
                                                            isStarred && 'text-amber-400'
                                                        )}
                                                        title={isStarred ? 'Unstar' : 'Star'}
                                                        onClick={() => onToggleStar(file)}
                                                    >
                                                        <Star className={cn('w-3.5 h-3.5', isStarred && 'fill-current')} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#2563EB] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                                        title="Preview"
                                                        onClick={() => onInspect(file)}
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#2563EB] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                                        title="Download"
                                                        onClick={() => onDownload(file)}
                                                    >
                                                        <DownloadIcon className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#2563EB] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                                        title="Share"
                                                        onClick={() => onShare(file)}
                                                    >
                                                        <Share2Icon className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                                        title="Move to Trash"
                                                        onClick={() => onDelete(file)}
                                                    >
                                                        <Trash2Icon className="w-3.5 h-3.5" />
                                                    </Button>
                                                </>
                                            ) : (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg"
                                                        title="Restore File"
                                                        onClick={() => onRestore(file.name)}
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                                                        title="Delete Permanently"
                                                        onClick={() => onDelete(file)}
                                                    >
                                                        <Trash2Icon className="w-3.5 h-3.5" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
