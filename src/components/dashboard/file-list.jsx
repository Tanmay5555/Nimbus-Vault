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
import { formatFileSize } from '@/utils/format'
import { getFileIconAndColor } from '@/components/dashboard/file-style'

export function FileList({
    files,
    view,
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
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm animate-fade-in-up">
            <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold text-xs uppercase border-b border-slate-200 dark:border-slate-800">
                    <tr>
                        <th className="px-4 py-4 w-10 text-center">
                            <button onClick={() => toggleSelectAll(files)}>
                                <Square className="w-4 h-4 opacity-50" />
                            </button>
                        </th>
                        <th className="px-6 py-4">Name</th>
                        <th className="px-4 py-4">Tag</th>
                        <th className="px-6 py-4">Size</th>
                        <th className="px-6 py-4">Date Modified</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {files.map((file) => {
                        const style = getFileIconAndColor(file.name)
                        const fullPath = getObjectPath(file.name)
                        const meta = vaultItemsByPath[fullPath]
                        const isStarred = Boolean(meta?.is_starred)
                        const isSelected = selectedFiles.includes(file.name)
                        const fileTag = meta?.tag || null

                        return (
                            <tr
                                key={file.id || file.name}
                                className={cn(
                                    'hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group',
                                    isSelected && 'bg-orange-500/5 dark:bg-orange-500/10'
                                )}
                            >
                                <td className="px-4 py-4 text-center">
                                    <button onClick={() => toggleSelectFile(file.name)}>
                                        {isSelected ? (
                                            <CheckSquare className="w-4 h-4 text-orange-500" />
                                        ) : (
                                            <Square className="w-4 h-4 opacity-30 group-hover:opacity-100" />
                                        )}
                                    </button>
                                </td>
                                <td className="px-6 py-4 cursor-pointer" onClick={() => onInspect(file)}>
                                    <div className="flex items-center gap-3">
                                        {style.icon}
                                        <div>
                                            <span className="font-semibold text-slate-900 dark:text-slate-100 block">{file.name}</span>
                                            <span className={cn('text-[9px] px-1.5 py-0.2 rounded uppercase font-bold border', style.badge)}>
                                                {style.extLabel}
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-4">
                                    {fileTag ? (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                            ● {fileTag}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-slate-400">-</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                                    {formatFileSize(file.metadata?.size)}
                                </td>
                                <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                                    {file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Today'}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {view !== 'trash' ? (
                                            <>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className={cn('h-8 w-8 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg', isStarred && 'text-amber-500')}
                                                    title={isStarred ? 'Unstar' : 'Star'}
                                                    onClick={() => onToggleStar(file.name)}
                                                >
                                                    <Star className={cn('w-4 h-4', isStarred && 'fill-current')} />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg" title="Preview" onClick={() => onInspect(file)}>
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg" title="Download" onClick={() => onDownload(file.name)}>
                                                    <DownloadIcon className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg" title="Share" onClick={() => onShare(file.name)}>
                                                    <Share2Icon className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-500 rounded-lg" title="Move to Trash" onClick={() => onDelete(file.name)}>
                                                    <Trash2Icon className="w-4 h-4" />
                                                </Button>
                                            </>
                                        ) : (
                                            <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg" title="Restore File" onClick={() => onRestore(file.name)}>
                                                    <RotateCcw className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg" title="Delete Permanently" onClick={() => onDelete(file.name)}>
                                                    <Trash2Icon className="w-4 h-4" />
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
    )
}
