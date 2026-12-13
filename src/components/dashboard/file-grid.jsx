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
import { Card, CardContent } from '@/components/ui/card'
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
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {files.map((file, index) => {
                const style = getFileIconAndColor(file.name)
                const fullPath = getObjectPath(file.name)
                const meta = vaultItemsByPath[fullPath]
                const isStarred = Boolean(meta?.is_starred)
                const isSelected = selectedFiles.includes(file.name)
                const fileTag = meta?.tag || null
                const isTagMenuOpen = activeTagMenuFile === file.name
                const tagConfig = TAG_OPTIONS.find((t) => t.name === fileTag)

                return (
                    <Card
                        key={file.id || file.name}
                        style={{ animationDelay: `${index * 35}ms` }}
                        className={cn(
                            'group relative hover:shadow-xl transition-all duration-300 border bg-white dark:bg-slate-900 rounded-3xl overflow-hidden animate-fade-in-up flex flex-col',
                            isSelected
                                ? 'ring-2 ring-orange-500 border-orange-500 bg-orange-500/5 dark:bg-orange-500/10'
                                : 'border-slate-200 dark:border-slate-800',
                            style.glowColor
                        )}
                    >
                        <CardContent className="p-5 flex flex-col flex-1">
                            <div className="flex justify-between items-center mb-3">
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            toggleSelectFile(file.name)
                                        }}
                                        className="text-slate-400 hover:text-orange-500 transition-colors"
                                    >
                                        {isSelected ? (
                                            <CheckSquare className="w-5 h-5 text-orange-500" />
                                        ) : (
                                            <Square className="w-5 h-5 opacity-40 group-hover:opacity-100" />
                                        )}
                                    </button>
                                    <span className={cn('px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase border tracking-wider', style.badge)}>
                                        {style.extLabel}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1">
                                    {view !== 'trash' && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className={cn('h-7 w-7 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg', isStarred && 'text-amber-500')}
                                            title={isStarred ? 'Unstar' : 'Star'}
                                            onClick={() => onToggleStar(file.name)}
                                        >
                                            <Star className={cn('w-3.5 h-3.5', isStarred && 'fill-current')} />
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 rounded-lg"
                                        title="Inspect & Preview"
                                        onClick={() => onInspect(file)}
                                    >
                                        <Eye className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </div>

                            <div
                                onClick={() => onInspect(file)}
                                className="h-28 flex items-center justify-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl mb-4 cursor-pointer group-hover:scale-[1.02] transition-transform duration-300 border border-slate-100 dark:border-slate-800"
                            >
                                <div className="transform group-hover:scale-110 transition-transform duration-300">
                                    {style.icon}
                                </div>
                            </div>

                            <div className="cursor-pointer mb-3" onClick={() => onInspect(file)}>
                                <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate text-sm mb-1" title={file.name}>
                                    {file.name}
                                </h3>
                                <div className="flex items-center justify-between text-xs text-slate-400">
                                    <span>{formatFileSize(file.metadata?.size)}</span>
                                    <span>{file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Today'}</span>
                                </div>
                            </div>

                            <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between relative">
                                {fileTag ? (
                                    <div className="flex items-center gap-1">
                                        <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1', tagConfig?.pillClass)}>
                                            ● {fileTag}
                                        </span>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onSetTag(file.name, fileTag)
                                            }}
                                            className="text-slate-400 hover:text-rose-500 text-xs"
                                            title="Remove tag"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setActiveTagMenuFile(isTagMenuOpen ? null : file.name)
                                        }}
                                        className="text-[11px] font-semibold text-slate-400 hover:text-orange-500 flex items-center gap-1"
                                    >
                                        <Tag className="w-3 h-3" /> + Tag
                                    </button>
                                )}

                                {isTagMenuOpen && (
                                    <div className="absolute bottom-10 left-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 z-30 flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-150">
                                        {TAG_OPTIONS.map((tag) => (
                                            <button
                                                key={tag.name}
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onSetTag(file.name, tag.name)
                                                    setActiveTagMenuFile(null)
                                                }}
                                                className="px-2 py-1 text-[10px] font-bold rounded-lg hover:opacity-80 transition-opacity"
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

                                <div className="flex items-center gap-1">
                                    {view !== 'trash' ? (
                                        <>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-orange-600 rounded-lg" title="Download" onClick={() => onDownload(file.name)}>
                                                <DownloadIcon className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-orange-600 rounded-lg" title="Share" onClick={() => onShare(file.name)}>
                                                <Share2Icon className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-rose-500 rounded-lg" title="Move to Trash" onClick={() => onDelete(file.name)}>
                                                <Trash2Icon className="w-3.5 h-3.5" />
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 rounded-lg" title="Restore File" onClick={() => onRestore(file.name)}>
                                                <RotateCcw className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500 rounded-lg" title="Delete Permanently" onClick={() => onDelete(file.name)}>
                                                <Trash2Icon className="w-3.5 h-3.5" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}
