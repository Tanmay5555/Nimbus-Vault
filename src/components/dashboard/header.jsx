'use client'

import { useState } from 'react'
import {
    Menu,
    Search,
    X,
    LayoutGrid,
    List as ListIcon,
    Sun,
    Moon,
    ChevronDown,
    User,
    LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TimeGradientBadge } from '@/components/time-gradient-selector'
import { cn } from '@/utils/cn'

export function DashboardHeader({
    user,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    theme,
    setTheme,
    onOpenMobileSidebar,
    onOpenCommandPalette,
    onOpenProfile,
    onSignOut,
}) {
    const [isProfileOpen, setIsProfileOpen] = useState(false)

    return (
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-8 bg-white dark:bg-slate-900 flex-shrink-0 z-10">
            <div className="flex items-center gap-3">
                <button
                    className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={onOpenMobileSidebar}
                >
                    <Menu className="w-6 h-6" />
                </button>

                <div
                    className="relative w-48 sm:w-80 md:w-96 cursor-pointer"
                    onClick={onOpenCommandPalette}
                >
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        readOnly
                        placeholder="Search & commands (Ctrl+K)..."
                        className="bg-slate-100 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 transition-all pl-10 pr-8 rounded-xl text-xs sm:text-sm cursor-pointer"
                        value={searchQuery}
                    />
                    {searchQuery && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                setSearchQuery('')
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-3">
                <TimeGradientBadge />

                <div className="hidden sm:flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                    <button
                        onClick={() => setViewMode('grid')}
                        className={cn(
                            'p-1.5 rounded-lg transition-all',
                            viewMode === 'grid'
                                ? 'bg-white dark:bg-slate-900 shadow-sm text-orange-500'
                                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                        )}
                        title="Grid View"
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={cn(
                            'p-1.5 rounded-lg transition-all',
                            viewMode === 'list'
                                ? 'bg-white dark:bg-slate-900 shadow-sm text-orange-500'
                                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                        )}
                        title="List View"
                    >
                        <ListIcon className="w-4 h-4" />
                    </button>
                </div>

                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    title="Toggle Theme"
                >
                    {theme === 'dark' ? (
                        <Sun className="w-5 h-5 text-amber-400" />
                    ) : (
                        <Moon className="w-5 h-5 text-slate-600" />
                    )}
                </Button>

                <div className="relative">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-slate-800 focus:outline-none"
                    >
                        <div className="text-right hidden sm:block">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-none truncate max-w-[120px]">
                                {user.user_metadata?.full_name || user.email?.split('@')[0]}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">10 GB Vault</p>
                        </div>
                        <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-amber-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                            {(user.user_metadata?.full_name?.[0] || user.email?.[0])?.toUpperCase()}
                        </div>
                        <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform', isProfileOpen && 'rotate-180')} />
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 top-12 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 mb-1">
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                    {user.user_metadata?.full_name || 'User'}
                                </p>
                                <p className="text-xs text-slate-400 truncate">{user.email}</p>
                            </div>

                            <div className="px-2 space-y-1">
                                <Button
                                    variant="ghost"
                                    className="w-full justify-start gap-2.5 h-9 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-xl"
                                    onClick={() => {
                                        setIsProfileOpen(false)
                                        onOpenProfile()
                                    }}
                                >
                                    <User className="w-4 h-4" />
                                    Profile Settings
                                </Button>
                            </div>

                            <div className="mt-1 px-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                                <Button
                                    variant="ghost"
                                    className="w-full justify-start gap-2.5 h-9 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl"
                                    onClick={onSignOut}
                                >
                                    <LogOut className="w-4 h-4" />
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}
