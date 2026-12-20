'use client'

import { useState } from 'react'
import {
    CheckSquare,
    Square,
    Star,
    Eye,
    Tag,
    X,
    DownloadIcon,
    Share2Icon,
    Trash2Icon,
    RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { formatFileSize, TAG_OPTIONS } from '@/utils/format'
import { getFileIconAndColor } from '@/components/dashboard/file-style'

export function FileGrid({
    files,
    view,
    selectedFiles,
    toggleSelectFile,
    getObjectPath,
    vaultItemsByPath,
    onToggleStar,
    onSetTag,
    onInspect,
    onDownload,
    onShare,
    onDelete,
    onRestore,
}) {
    const [activeTagMenuFile, setActiveTagMenuFile] = useState(null)

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {files.map((file, index) => {
                const style = getFileIconAndColor(file.name)
                const fullPath = getObjectPath(file)
                const meta = vaultItemsByPath[fullPath]
                const isStarred = Boolean(meta?.is_starred)
                const selectionKey = fullPath || file.name
                const isSelected = selectedFiles.includes(selectionKey)
                const fileTag = meta?.tag || null
                const isTagMenuOpen = activeTagMenuFile === selectionKey
                const tagConfig = TAG_OPTIONS.find((t) => t.name === fileTag)

                return (
                    <div
                        key={file.id || fullPath || file.name}
                        style={{ animationDelay: `${index * 25}ms` }}
                        className={cn(
                            'group relative rounded-2xl border bg-white dark:bg-slate-900 p-4 flex flex-col transition-all animate-fade-in-up',
                            isSelected
                                ? 'border-[#2563EB] ring-1 ring-[#2563EB]/30 bg-blue-50/30 dark:bg-blue-950/20'
                                : 'border-slate-200/80 dark:border-slate-800 hover:shadow-xs',
                            style.glowColor
                        )}
                    >
                        <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        toggleSelectFile(selectionKey)
                                    }}
                                    className="text-slate-400 hover:text-[#2563EB] transition-colors"
                                >
                                    {isSelected ? (
                                        <CheckSquare className="w-4 h-4 text-[#2563EB]" />
                                    ) : (
                                        <Square className="w-4 h-4 opacity-40 group-hover:opacity-100" />
                                    )}
                                </button>
                                <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border tracking-wide', style.badge)}>
                                    {style.extLabel}
                                </span>
                            </div>

                            <div className="flex items-center gap-0.5">
                                {view !== 'trash' && (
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
                                )}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#2563EB]"
                                    title="Inspect & Preview"
                                    onClick={() => onInspect(file)}
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>

                        <div
                            onClick={() => onInspect(file)}
                            className="h-24 flex items-center justify-center bg-[#F7F8FA] dark:bg-slate-800/40 rounded-xl mb-3.5 cursor-pointer border border-slate-100 dark:border-slate-800 group-hover:border-slate-200 dark:group-hover:border-slate-700 transition-colors"
                        >
                            {style.largeIcon}
                        </div>

                        <div className="cursor-pointer mb-3" onClick={() => onInspect(file)}>
                            <h3 className="font-medium text-slate-900 dark:text-slate-100 truncate text-[13px]" title={file.name}>
                                {file.name}
                            </h3>
                            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                                <span>{formatFileSize(file.metadata?.size)}</span>
                                <span>{file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Today'}</span>
                            </div>
                        </div>

                        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between relative">
                            {fileTag ? (
                                <div className="flex items-center gap-1">
                                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium border flex items-center gap-1', tagConfig?.pillClass)}>
                                        ● {fileTag}
                                    </span>
                                    {view !== 'trash' && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onSetTag(file, fileTag)
                                            }}
                                            className="text-slate-400 hover:text-rose-500 text-xs"
                                            title="Remove tag"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            ) : view !== 'trash' ? (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setActiveTagMenuFile(isTagMenuOpen ? null : selectionKey)
                                    }}
                                    className="text-[11px] font-medium text-slate-400 hover:text-[#2563EB] flex items-center gap-1"
                                >
                                    <Tag className="w-3 h-3" /> Add tag
                                </button>
                            ) : (
                                <span className="text-[11px] text-slate-400">Trashed</span>
                            )}

                            {isTagMenuOpen && view !== 'trash' && (
                                <div className="absolute bottom-10 left-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 z-30 flex items-center gap-1 animate-fade-in-up">
                                    {TAG_OPTIONS.map((tag) => (
                                        <button
                                            key={tag.name}
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onSetTag(file, tag.name)
                                                setActiveTagMenuFile(null)
                                            }}
                                            className="px-2 py-1 text-[10px] font-semibold rounded-md hover:opacity-80 transition-opacity"
                                            style={{
                                                backgroundColor: tag.swatchBg,
                                                color: tag.swatchText,
                                            }}
                                        >
                                            {tag.name}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="flex items-center gap-0.5">
                                {view !== 'trash' ? (
                                    <>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-[#2563EB] rounded-lg" title="Download" onClick={() => onDownload(file)}>
                                            <DownloadIcon className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-[#2563EB] rounded-lg" title="Share" onClick={() => onShare(file)}>
                                            <Share2Icon className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-rose-500 rounded-lg" title="Move to Trash" onClick={() => onDelete(file)}>
                                            <Trash2Icon className="w-3.5 h-3.5" />
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 rounded-lg" title="Restore File" onClick={() => onRestore(file.name)}>
                                            <RotateCcw className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500 rounded-lg" title="Delete Permanently" onClick={() => onDelete(file)}>
                                            <Trash2Icon className="w-3.5 h-3.5" />
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
