'use client'

import {
    Cloud,
    CloudUpload,
    Home,
    FolderIcon,
    Star,
    Clock,
    Trash2Icon,
    HardDrive,
    Settings,
    X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { formatFileSize, STORAGE_QUOTA_BYTES } from '@/utils/format'

export function DashboardSidebar({
    view,
    setView,
    setCurrentPath,
    isMobileOpen,
    setIsMobileOpen,
    uploading,
    fileInputRef,
    onUploadChange,
    timeTheme,
    storageSummary,
    onOpenAnalytics,
    onOpenProfile,
}) {
    const { totalSize, usagePercentage, docsSize, imgsSize, vidsSize, audioSize } = storageSummary

    const navItems = [
        { id: 'home', label: 'Home Landing', icon: Home, iconClass: '', customColor: timeTheme.accentColor, resetPath: false },
        { id: 'files', label: 'My Files', icon: FolderIcon, iconClass: 'text-orange-500', resetPath: true },
        { id: 'starred', label: 'Starred', icon: Star, iconClass: 'text-amber-500', resetPath: true },
        { id: 'recent', label: 'Recent', icon: Clock, iconClass: 'text-purple-500', resetPath: true },
        { id: 'trash', label: 'Trash', icon: Trash2Icon, iconClass: 'text-rose-500', resetPath: true },
    ]

    return (
        <aside
            className={cn(
                'fixed lg:static inset-y-0 left-0 w-64 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 flex-shrink-0 z-50 transition-transform duration-300',
                isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            )}
        >
            <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="bg-gradient-to-tr from-orange-500 to-amber-500 p-2 rounded-xl text-white shadow-md">
                        <Cloud className="w-6 h-6" />
                    </div>
                    <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                        NimbusVault
                    </span>
                </div>
                <button
                    className="lg:hidden text-slate-400 hover:text-slate-600"
                    onClick={() => setIsMobileOpen(false)}
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            <div className="px-6 mb-6">
                <Button
                    className={cn(
                        'w-full text-white shadow-lg hover:shadow-xl transition-all h-12 text-sm font-bold rounded-xl gap-2',
                        timeTheme.buttonGradient,
                        timeTheme.buttonHover
                    )}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                >
                    <CloudUpload className="w-5 h-5" />
                    {uploading ? 'Uploading...' : 'Upload Files'}
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={onUploadChange}
                    disabled={uploading}
                />
            </div>

            <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
                {navItems.map((item) => {
                    const IconComponent = item.icon
                    return (
                        <Button
                            key={item.id}
                            variant="ghost"
                            className={cn(
                                'w-full justify-start gap-3 font-semibold rounded-xl h-11',
                                view === item.id
                                    ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                            )}
                            onClick={() => {
                                setView(item.id)
                                if (item.resetPath) setCurrentPath([])
                                setIsMobileOpen(false)
                            }}
                        >
                            <IconComponent
                                className={cn('w-5 h-5', item.iconClass)}
                                style={item.customColor ? { color: item.customColor } : undefined}
                            />
                            {item.label}
                        </Button>
                    )
                })}
            </nav>

            <div
                onClick={onOpenAnalytics}
                className="p-6 border-t border-slate-200 dark:border-slate-800 mt-auto bg-slate-50/50 dark:bg-slate-950/50 cursor-pointer hover:bg-slate-100/60 dark:hover:bg-slate-800/40 transition-colors"
            >
                <div className="flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                    <HardDrive className="w-4 h-4 text-orange-500" />
                    <span>Storage Analytics</span>
                    <span className="ml-auto text-xs text-slate-500 dark:text-slate-400 font-medium">
                        {formatFileSize(totalSize)} / 10 GB ({Math.round(usagePercentage)}%)
                    </span>
                </div>

                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2.5 mb-3 overflow-hidden flex transition-all duration-500">
                    <div className="bg-blue-500 h-2.5 transition-all duration-500" style={{ width: `${(docsSize / STORAGE_QUOTA_BYTES) * 100}%` }} />
                    <div className="bg-emerald-500 h-2.5 transition-all duration-500" style={{ width: `${(imgsSize / STORAGE_QUOTA_BYTES) * 100}%` }} />
                    <div className="bg-purple-500 h-2.5 transition-all duration-500" style={{ width: `${(vidsSize / STORAGE_QUOTA_BYTES) * 100}%` }} />
                    <div className="bg-amber-500 h-2.5 transition-all duration-500" style={{ width: `${(audioSize / STORAGE_QUOTA_BYTES) * 100}%` }} />
                </div>

                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px] text-slate-500 dark:text-slate-400 mb-4">
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" />Docs: {formatFileSize(docsSize)}</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" />Imgs: {formatFileSize(imgsSize)}</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-500" />Vids: {formatFileSize(vidsSize)}</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" />Audio: {formatFileSize(audioSize)}</div>
                </div>

                <Button
                    variant="outline"
                    className="w-full justify-start gap-2.5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                    onClick={(e) => {
                        e.stopPropagation()
                        onOpenProfile()
                    }}
                >
                    <Settings className="w-4 h-4 text-slate-400" />
                    Profile &amp; Security
                </Button>
            </div>
        </aside>
    )
}
