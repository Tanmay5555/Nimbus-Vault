'use client'

import {
    LayoutDashboard,
    FolderIcon,
    Star,
    Clock,
    Trash2Icon,
    CreditCard,
    Plus,
    FileText,
    X,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { formatFileSize } from '@/utils/format'
import { BrandMark } from '@/components/brand-mark'

export function DashboardSidebar({
    user,
    view,
    setView,
    setCurrentPath,
    selectedCategory,
    setSelectedCategory,
    folders = [],
    starredFiles = [],
    isMobileOpen,
    setIsMobileOpen,
    fileInputRef,
    onUploadChange,
    uploading,
    membership,
    isNearQuota,
    isUploadBlocked,
    onOpenCreateFolder,
    onSelectStarredFile,
    onOpenProfile,
}) {
    const usedBytes = membership?.storageUsedBytes ?? 0
    const limitBytes = membership?.storageLimitBytes ?? 1073741824
    const usagePercentage = Math.min((usedBytes / Math.max(limitBytes, 1)) * 100, 100)
    const tierName = membership?.rules?.name || 'Free Starter'

    const navItems = [
        { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, resetPath: true },
        { id: 'files', label: 'My files', icon: FolderIcon, resetPath: true },
        { id: 'starred', label: 'Starred', icon: Star, resetPath: true },
        { id: 'recent', label: 'Recent', icon: Clock, resetPath: true },
        { id: 'trash', label: 'Trash', icon: Trash2Icon, resetPath: true },
        { id: 'plans', label: 'Plan & billing', icon: CreditCard, resetPath: true },
    ]

    const categoryItems = [
        { id: 'images', label: 'Images', dot: 'bg-[#2563EB]' },
        { id: 'documents', label: 'Documents', dot: 'bg-amber-500' },
        { id: 'videos', label: 'Videos', dot: 'bg-emerald-500' },
        { id: 'audio', label: 'Audio', dot: 'bg-violet-500' },
    ]

    const fullName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
    const initials = fullName
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <aside
            className={cn(
                'fixed lg:static inset-y-0 left-0 w-60 border-r border-slate-200/80 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 flex-shrink-0 z-50 transition-transform duration-300',
                isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            )}
        >
            {/* Brand Header */}
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 shrink-0">
                <button
                    onClick={() => {
                        setView('overview')
                        setCurrentPath([])
                        setIsMobileOpen(false)
                    }}
                    className="focus:outline-none"
                >
                    <BrandMark />
                </button>
                <button
                    className="lg:hidden p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    onClick={() => setIsMobileOpen(false)}
                    aria-label="Close sidebar"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Hidden Global Upload Input */}
            <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={onUploadChange}
                disabled={uploading || isUploadBlocked}
            />

            {/* Scrollable Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
                <nav className="space-y-0.5">
                    {navItems.map((item) => {
                        const IconComponent = item.icon
                        const isActive = view === item.id
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    setView(item.id)
                                    if (item.resetPath) setCurrentPath([])
                                    if (item.id !== 'files') setSelectedCategory('all')
                                    setIsMobileOpen(false)
                                }}
                                className={cn(
                                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors text-left',
                                    isActive
                                        ? 'bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                )}
                            >
                                <IconComponent className="w-4 h-4 shrink-0" />
                                <span>{item.label}</span>
                            </button>
                        )
                    })}
                </nav>

                {/* Folders Section */}
                <div>
                    <div className="px-3 mb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
                            Folders
                        </span>
                        <button
                            onClick={onOpenCreateFolder}
                            className="p-0.5 rounded text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                            title="Create a folder"
                        >
                            <Plus className="w-3.5 h-3.5" />
                        </button>
                    </div>
                    {folders.length > 0 ? (
                        <div className="space-y-0.5">
                            {folders.slice(0, 5).map((folder) => (
                                <button
                                    key={folder.name}
                                    onClick={() => {
                                        setView('files')
                                        setCurrentPath([folder.name])
                                        setIsMobileOpen(false)
                                    }}
                                    className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[12px] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                                >
                                    <span className="flex items-center gap-2 truncate">
                                        <FolderIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span className="truncate">{folder.name}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <button
                            onClick={onOpenCreateFolder}
                            className="w-full px-3 py-1.5 text-left text-[11px] text-slate-400 hover:text-[#2563EB] transition-colors"
                        >
                            + New folder
                        </button>
                    )}
                </div>

                {/* Starred Quick Access */}
                {starredFiles.length > 0 && (
                    <div>
                        <div className="px-3 mb-1.5">
                            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
                                Starred
                            </span>
                        </div>
                        <div className="space-y-0.5">
                            {starredFiles.slice(0, 4).map((item) => (
                                <button
                                    key={item.path || item.name}
                                    onClick={() => {
                                        if (onSelectStarredFile) onSelectStarredFile(item)
                                        setIsMobileOpen(false)
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors text-left"
                                >
                                    <FileText className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    <span className="truncate">{item.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Categories */}
                <div>
                    <div className="px-3 mb-1.5">
                        <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
                            Categories
                        </span>
                    </div>
                    <div className="space-y-0.5">
                        {categoryItems.map((cat) => {
                            const isCatActive = view === 'files' && selectedCategory === cat.id
                            return (
                                <button
                                    key={cat.id}
                                    onClick={() => {
                                        setView('files')
                                        setCurrentPath([])
                                        setSelectedCategory(cat.id)
                                        setIsMobileOpen(false)
                                    }}
                                    className={cn(
                                        'w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors text-left',
                                        isCatActive
                                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                    )}
                                >
                                    <span className={cn('w-2 h-2 rounded-full shrink-0', cat.dot)} />
                                    <span>{cat.label}</span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Storage Meter & User Footer */}
            <div className="border-t border-slate-100 dark:border-slate-800 p-4 space-y-4 bg-white dark:bg-slate-900 shrink-0">
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            Storage
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                                {tierName.split(' ')[0]}
                            </span>
                        </span>
                        <button
                            onClick={() => {
                                setView('plans')
                                setIsMobileOpen(false)
                            }}
                            className="text-[11px] font-medium text-[#2563EB] hover:underline"
                        >
                            Manage plan
                        </button>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                            className={cn(
                                'h-1.5 rounded-full transition-all duration-500',
                                isUploadBlocked
                                    ? 'bg-rose-500'
                                    : isNearQuota
                                      ? 'bg-amber-500'
                                      : 'bg-[#2563EB]'
                            )}
                            style={{ width: `${Math.max(usagePercentage, usedBytes > 0 ? 2 : 0)}%` }}
                        />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                        <span className={cn(isUploadBlocked ? 'text-rose-600 font-medium' : isNearQuota ? 'text-amber-600 font-medium' : 'text-slate-400')}>
                            {formatFileSize(usedBytes)} of {formatFileSize(limitBytes)}
                        </span>
                        {isUploadBlocked ? (
                            <span className="text-[10px] font-semibold text-rose-600">Full</span>
                        ) : isNearQuota ? (
                            <span className="text-[10px] font-semibold text-amber-600">{Math.round(usagePercentage)}%</span>
                        ) : null}
                    </div>
                </div>

                <button
                    onClick={onOpenProfile}
                    className="w-full flex items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-left hover:opacity-80 transition-opacity"
                >
                    <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {fullName}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                    </div>
                </button>
            </div>
        </aside>
    )
}
