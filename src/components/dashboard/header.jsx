'use client'

import { useState, useSyncExternalStore } from 'react'
import {
    Menu,
    Search,
    X,
    LayoutGrid,
    List as ListIcon,
    Sun,
    Moon,
    ChevronDown,
    ChevronRight,
    User,
    CreditCard,
    Home,
    LogOut,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/utils/cn'

const emptySubscribe = () => () => {}

export function DashboardHeader({
    user,
    view,
    currentPath,
    onNavigateRoot,
    onNavigateFolder,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    resolvedTheme,
    setTheme,
    onOpenMobileSidebar,
    onOpenCommandPalette,
    onOpenProfile,
    onOpenPlans,
    onOpenHome,
    onSignOut,
}) {
    const [isProfileOpen, setIsProfileOpen] = useState(false)
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

    const viewLabels = {
        overview: 'Overview',
        files: 'My files',
        starred: 'Starred',
        recent: 'Recent',
        trash: 'Trash',
        plans: 'Plan & Billing',
    }

    const fullName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
    const initials = fullName
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <header className="h-14 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-4 sm:px-7 bg-white dark:bg-slate-900 flex-shrink-0 z-20">
            {/* Left: Mobile trigger & Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
                <button
                    className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={onOpenMobileSidebar}
                    aria-label="Open menu"
                >
                    <Menu className="w-5 h-5" />
                </button>

                <nav className="flex items-center text-xs text-slate-400 dark:text-slate-500 space-x-1.5 truncate">
                    <button
                        onClick={onNavigateRoot}
                        className="hover:text-slate-700 dark:hover:text-slate-200 font-medium transition-colors"
                    >
                        {view === 'plans' ? 'Workspace' : 'Dashboard'}
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
                    <button
                        onClick={() => onNavigateFolder(-1)}
                        className={cn(
                            'transition-colors truncate',
                            currentPath.length === 0
                                ? 'font-medium text-slate-700 dark:text-slate-200 pointer-events-none'
                                : 'hover:text-slate-700 dark:hover:text-slate-200'
                        )}
                    >
                        {viewLabels[view] || 'Overview'}
                    </button>
                    {currentPath.map((folder, index) => (
                        <div key={`${folder}-${index}`} className="flex items-center space-x-1.5 min-w-0">
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
                            <button
                                onClick={() => onNavigateFolder(index)}
                                className={cn(
                                    'truncate transition-colors',
                                    index === currentPath.length - 1
                                        ? 'font-medium text-slate-800 dark:text-slate-100 pointer-events-none'
                                        : 'hover:text-slate-700 dark:hover:text-slate-200'
                                )}
                            >
                                {folder}
                            </button>
                        </div>
                    ))}
                </nav>
            </div>

            {/* Right: Search, View Toggle, Theme, User */}
            <div className="flex items-center gap-2 sm:gap-2.5">
                <div className="relative w-36 sm:w-56 md:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <Input
                        placeholder="Search files and folders..."
                        className="bg-[#F7F8FA] dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 pl-8 pr-12 rounded-lg text-xs h-8.5"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery ? (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            aria-label="Clear search"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    ) : (
                        <button
                            onClick={onOpenCommandPalette}
                            className="hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-400 hover:text-slate-600"
                            title="Open Command Palette (Ctrl+K)"
                        >
                            ⌘K
                        </button>
                    )}
                </div>

                {view !== 'plans' && (
                    <div className="hidden sm:flex bg-[#F7F8FA] dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={cn(
                                'p-1.5 rounded-md transition-colors',
                                viewMode === 'grid'
                                    ? 'bg-white dark:bg-slate-900 shadow-xs text-[#2563EB]'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                            )}
                            title="Grid View"
                        >
                            <LayoutGrid className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={cn(
                                'p-1.5 rounded-md transition-colors',
                                viewMode === 'list'
                                    ? 'bg-white dark:bg-slate-900 shadow-xs text-[#2563EB]'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                            )}
                            title="List View"
                        >
                            <ListIcon className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}

                <button
                    onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Toggle Theme"
                    aria-label="Toggle theme"
                >
                    {!mounted ? (
                        <span className="block w-4 h-4" />
                    ) : resolvedTheme === 'dark' ? (
                        <Sun className="w-4 h-4" />
                    ) : (
                        <Moon className="w-4 h-4" />
                    )}
                </button>

                <div className="relative">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-1.5 pl-1.5 focus:outline-none"
                    >
                        <div className="w-8 h-8 bg-[#2563EB] rounded-full flex items-center justify-center text-white font-semibold text-xs shadow-xs">
                            {initials}
                        </div>
                        <ChevronDown className={cn('w-3.5 h-3.5 text-slate-400 transition-transform', isProfileOpen && 'rotate-180')} />
                    </button>

                    {isProfileOpen && (
                        <>
                            <div className="fixed inset-0 z-30" onClick={() => setIsProfileOpen(false)} />
                            <div className="absolute right-0 top-11 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 py-1.5 z-40 animate-fade-in-up">
                                <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
                                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                        {fullName}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                                </div>

                                <div className="p-1 space-y-0.5">
                                    <button
                                        onClick={() => {
                                            setIsProfileOpen(false)
                                            onOpenProfile()
                                        }}
                                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <User className="w-3.5 h-3.5" />
                                        Profile &amp; security
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsProfileOpen(false)
                                            onOpenPlans()
                                        }}
                                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <CreditCard className="w-3.5 h-3.5" />
                                        Plan &amp; billing
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsProfileOpen(false)
                                            onOpenHome()
                                        }}
                                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <Home className="w-3.5 h-3.5" />
                                        Product home
                                    </button>
                                </div>

                                <div className="mt-1 p-1 border-t border-slate-100 dark:border-slate-800">
                                    <button
                                        onClick={onSignOut}
                                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                    >
                                        <LogOut className="w-3.5 h-3.5" />
                                        Sign out
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    )
}
