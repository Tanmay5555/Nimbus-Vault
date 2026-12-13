'use client'

import { FileText, Image as ImageIcon, Video, Music } from 'lucide-react'
import { cn } from '@/utils/cn'
import { formatFileSize } from '@/utils/format'

export function DashboardStatCards({
    selectedCategory,
    setSelectedCategory,
    stats,
}) {
    const cards = [
        {
            id: 'documents',
            label: 'Docs',
            count: stats.docsCount,
            size: stats.docsSize,
            icon: FileText,
            activeBg: 'bg-blue-500/10 border-blue-500 shadow-lg',
            hoverBorder: 'hover:border-blue-300',
            iconBg: 'bg-blue-500/10 text-blue-500',
            badge: 'text-blue-600 dark:text-blue-400 bg-blue-500/15',
        },
        {
            id: 'images',
            label: 'Images',
            count: stats.imgsCount,
            size: stats.imgsSize,
            icon: ImageIcon,
            activeBg: 'bg-emerald-500/10 border-emerald-500 shadow-lg',
            hoverBorder: 'hover:border-emerald-300',
            iconBg: 'bg-emerald-500/10 text-emerald-500',
            badge: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15',
        },
        {
            id: 'videos',
            label: 'Videos',
            count: stats.vidsCount,
            size: stats.vidsSize,
            icon: Video,
            activeBg: 'bg-purple-500/10 border-purple-500 shadow-lg',
            hoverBorder: 'hover:border-purple-300',
            iconBg: 'bg-purple-500/10 text-purple-500',
            badge: 'text-purple-600 dark:text-purple-400 bg-purple-500/15',
        },
        {
            id: 'audio',
            label: 'Audio',
            count: stats.audioCount,
            size: stats.audioSize,
            icon: Music,
            activeBg: 'bg-amber-500/10 border-amber-500 shadow-lg',
            hoverBorder: 'hover:border-amber-300',
            iconBg: 'bg-amber-500/10 text-amber-500',
            badge: 'text-amber-600 dark:text-amber-400 bg-amber-500/15',
        },
    ]

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-2 animate-fade-in-up">
            {cards.map((card) => {
                const IconComponent = card.icon
                const isActive = selectedCategory === card.id
                return (
                    <div
                        key={card.id}
                        onClick={() => setSelectedCategory(isActive ? 'all' : card.id)}
                        className={cn(
                            'p-5 rounded-3xl border transition-all cursor-pointer group hover:scale-[1.02]',
                            isActive
                                ? card.activeBg
                                : `bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 ${card.hoverBorder}`
                        )}
                    >
                        <div className="flex justify-between items-center mb-3">
                            <div className={cn('p-3 rounded-2xl group-hover:scale-110 transition-transform', card.iconBg)}>
                                <IconComponent className="w-6 h-6" />
                            </div>
                            <span className={cn('text-[11px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider', card.badge)}>
                                {card.label}
                            </span>
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100">
                            {card.count} <span className="text-xs font-normal text-slate-400">files</span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">{formatFileSize(card.size)} total space</p>
                    </div>
                )
            })}
        </div>
    )
}
