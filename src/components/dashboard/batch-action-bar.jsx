'use client'

import { DownloadIcon, Star, Trash2Icon, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function BatchActionBar({
    selectedCount,
    onBatchDownload,
    onBatchStar,
    onBatchDelete,
    onClear,
}) {
    if (selectedCount === 0) return null

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 dark:bg-slate-100/90 text-white dark:text-slate-900 backdrop-blur-lg px-6 py-3.5 rounded-full shadow-2xl flex items-center gap-4 animate-slide-up border border-slate-700 dark:border-slate-200">
            <span className="text-xs font-extrabold tracking-wide">
                {selectedCount} file{selectedCount > 1 ? 's' : ''} selected
            </span>
            <div className="h-4 w-[1px] bg-slate-700 dark:bg-slate-300" />
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-full h-8 gap-1.5"
                    onClick={onBatchDownload}
                >
                    <DownloadIcon className="w-3.5 h-3.5" /> Download
                </Button>
                <Button
                    size="sm"
                    variant="secondary"
                    className="text-xs font-bold rounded-full h-8 gap-1.5"
                    onClick={onBatchStar}
                >
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-current" /> Star
                </Button>
                <Button
                    size="sm"
                    variant="destructive"
                    className="text-xs font-bold rounded-full h-8 gap-1.5"
                    onClick={onBatchDelete}
                >
                    <Trash2Icon className="w-3.5 h-3.5" /> Trash
                </Button>
                <button
                    onClick={onClear}
                    className="ml-2 text-slate-400 hover:text-white dark:hover:text-slate-900"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    )
}
