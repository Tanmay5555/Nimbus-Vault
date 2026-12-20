'use client'

import { ArrowRight } from 'lucide-react'
import { cn } from '@/utils/cn'
import { formatFileSize } from '@/utils/format'
import { FolderIllustration } from '@/components/brand-mark'

export function DashboardStatCards({
    selectedCategory,
    setSelectedCategory,
    stats,
    membership,
    onOpenAnalytics,
}) {
    const folderCards = [
        {
            id: 'images',
            label: 'Images',
            count: stats.imgsCount,
            size: stats.imgsSize,
            accent: 'blue',
        },
        {
            id: 'documents',
            label: 'Documents',
            count: stats.docsCount,
            size: stats.docsSize,
            accent: 'slate',
        },
        {
            id: 'videos',
            label: 'Videos',
            count: stats.vidsCount,
            size: stats.vidsSize,
            accent: 'emerald',
        },
    ]

    const limitBytes = membership?.storageLimitBytes || 1073741824
    const usedBytes = membership?.storageUsedBytes ?? stats.totalSize
    const safeQuota = Math.max(limitBytes, 1)
    const imgsPct = Math.min((stats.imgsSize / safeQuota) * 100, 100)
    const docsPct = Math.min((stats.docsSize / safeQuota) * 100, 100)
    const vidsPct = Math.min((stats.vidsSize / safeQuota) * 100, 100)
    const audioPct = Math.min((stats.audioSize / safeQuota) * 100, 100)

    const legendItems = [
        { label: 'Images', size: stats.imgsSize, dot: 'bg-[#2563EB]' },
        { label: 'Documents', size: stats.docsSize, dot: 'bg-amber-500' },
        { label: 'Videos', size: stats.vidsSize, dot: 'bg-emerald-500' },
        { label: 'Audio', size: stats.audioSize, dot: 'bg-violet-500' },
    ]

    return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 animate-fade-in-up">
            {/* 3 Visual Category Folder Cards (left 7 cols) */}
            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {folderCards.map((card) => {
                    const isActive = selectedCategory === card.id
                    return (
                        <button
                            key={card.id}
                            type="button"
                            onClick={() => setSelectedCategory(isActive ? 'all' : card.id)}
                            className={cn(
                                'text-left rounded-2xl border bg-white dark:bg-slate-900 p-5 transition-all flex flex-col justify-between group',
                                isActive
                                    ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20 shadow-xs'
                                    : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
                            )}
                        >
                            <div className="flex justify-center py-2">
                                <FolderIllustration
                                    className="w-20 h-16 transition-transform duration-200 group-hover:scale-105"
                                    accent={card.accent}
                                />
                            </div>
                            <div className="mt-3">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {card.label}
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {card.count} {card.count === 1 ? 'file' : 'files'} · {formatFileSize(card.size)}
                                </p>
                            </div>
                        </button>
                    )
                })}
            </div>

            {/* Storage Overview Card (right 5 cols) */}
            <div className="xl:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">
                            Storage overview
                        </p>
                        <div className="mt-1.5 flex items-baseline gap-1.5">
                            <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                                {formatFileSize(usedBytes)}
                            </span>
                            <span className="text-xs text-slate-400">
                                of {formatFileSize(limitBytes)} used
                            </span>
                        </div>
                    </div>
                    {onOpenAnalytics && (
                        <button
                            onClick={onOpenAnalytics}
                            className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                        >
                            Details
                            <ArrowRight className="w-3 h-3" />
                        </button>
                    )}
                </div>

                {/* Multi-Segment Bar */}
                <div className="my-4 w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    {imgsPct > 0 && (
                        <div
                            className="bg-[#2563EB] h-full transition-all duration-500"
                            style={{ width: `${Math.max(imgsPct, 2)}%` }}
                            title={`Images: ${formatFileSize(stats.imgsSize)}`}
                        />
                    )}
                    {docsPct > 0 && (
                        <div
                            className="bg-amber-500 h-full transition-all duration-500"
                            style={{ width: `${Math.max(docsPct, 2)}%` }}
                            title={`Documents: ${formatFileSize(stats.docsSize)}`}
                        />
                    )}
                    {vidsPct > 0 && (
                        <div
                            className="bg-emerald-500 h-full transition-all duration-500"
                            style={{ width: `${Math.max(vidsPct, 2)}%` }}
                            title={`Videos: ${formatFileSize(stats.vidsSize)}`}
                        />
                    )}
                    {audioPct > 0 && (
                        <div
                            className="bg-violet-500 h-full transition-all duration-500"
                            style={{ width: `${Math.max(audioPct, 2)}%` }}
                            title={`Audio: ${formatFileSize(stats.audioSize)}`}
                        />
                    )}
                </div>

                {/* 2x2 Breakdown Legend */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                    {legendItems.map((item) => (
                        <div key={item.label} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                <span className={cn('w-2 h-2 rounded-full shrink-0', item.dot)} />
                                {item.label}
                            </span>
                            <span className="text-slate-400 font-medium tabular-nums">
                                {formatFileSize(item.size)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
