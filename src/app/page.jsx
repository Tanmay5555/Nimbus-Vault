'use client'

import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
    CloudUpload,
    FolderPlus,
    FileIcon,
    Trash2Icon,
    Tag,
    CheckSquare,
    Square,
    X,
    Plus,
    ArrowRight,
    ChevronDown,
    AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/utils/cn'
import { getFileCategory, formatFileSize, TAG_OPTIONS } from '@/utils/format'
import { useVaultFiles } from '@/hooks/use-vault-files'
import { useMembership } from '@/hooks/use-membership'
import { HomeLanding } from '@/components/home-landing'
import { ShareDialog } from '@/components/share-dialog'
import { FileInspector } from '@/components/file-inspector'
import { CommandPalette } from '@/components/command-palette'
import { StorageAnalyticsModal } from '@/components/storage-analytics'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'
import { DashboardStatCards } from '@/components/dashboard/stat-cards'
import { FileGrid } from '@/components/dashboard/file-grid'
import { FileList } from '@/components/dashboard/file-list'
import { BatchActionBar } from '@/components/dashboard/batch-action-bar'
import { PlanBillingView } from '@/components/dashboard/plan-billing'
import { FolderIllustration } from '@/components/brand-mark'

function getTimeGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

function getFormattedDateEyebrow() {
    return new Date()
        .toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: '2-digit',
            year: 'numeric',
        })
        .toUpperCase()
}

const emptySubscribe = () => () => {}

export default function Dashboard() {
    const router = useRouter()
    const { addToast } = useToast()
    const { resolvedTheme, setTheme } = useTheme()
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
    const [view, setView] = useState('overview')
    const [viewMode, setViewMode] = useState('list')
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('all')
    const [selectedTagFilter, setSelectedTagFilter] = useState('all')
    const [filterLargeOnly, setFilterLargeOnly] = useState(false)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
    const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false)
    const [isCreatingFolder, setIsCreatingFolder] = useState(false)
    const [newFolderName, setNewFolderName] = useState('')
    const [isDragging, setIsDragging] = useState(false)
    const [shareDialogOpen, setShareDialogOpen] = useState(false)
    const [fileToShare, setFileToShare] = useState(null)
    const [inspectedFile, setInspectedFile] = useState(null)
    const [inspectedSignedUrl, setInspectedSignedUrl] = useState(null)
    const [previewLoading, setPreviewLoading] = useState(false)
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
    const [analyticsOpen, setAnalyticsOpen] = useState(false)
    const fileInputRef = useRef(null)

    const [userIdForMembership, setUserIdForMembership] = useState(null)
    const {
        membership,
        redeeming,
        isNearQuota,
        isUploadBlocked,
        isDowngradedOverQuota,
        refreshMembership,
        redeemPromoCode,
    } = useMembership({ user: userIdForMembership ? { id: userIdForMembership } : null, addToast })

    const vault = useVaultFiles({
        view,
        addToast,
        membership,
        onQuotaChange: refreshMembership,
        onQuotaBlocked: () => setView('plans'),
    })
    const {
        user,
        files,
        folders,
        currentPath,
        setCurrentPath,
        vaultItemsByPath,
        allVaultFiles,
        uploading,
        getObjectPath,
    } = vault

    useEffect(() => {
        const nextId = user?.id || null
        const t = setTimeout(() => setUserIdForMembership(nextId), 0)
        return () => clearTimeout(t)
    }, [user?.id])

    const canUploadInView = view !== 'trash' && view !== 'plans' && !isUploadBlocked
    const analyticsSource = allVaultFiles.length > 0 ? allVaultFiles : files
    const getItemSize = (item) => item.size_bytes ?? item.metadata?.size ?? 0

    const docsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'documents')
    const imgsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'images')
    const vidsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'videos')
    const audioFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'audio')

    const totalSize = analyticsSource.reduce((acc, file) => acc + getItemSize(file), 0)
    const storageLimitBytes = membership?.storageLimitBytes || 1073741824
    const storageSummary = {
        totalSize: membership?.storageUsedBytes ?? totalSize,
        usagePercentage: Math.min(((membership?.storageUsedBytes ?? totalSize) / Math.max(storageLimitBytes, 1)) * 100, 100),
        docsSize: docsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        imgsSize: imgsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        vidsSize: vidsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        audioSize: audioFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        docsCount: docsFiles.length,
        imgsCount: imgsFiles.length,
        vidsCount: vidsFiles.length,
        audioCount: audioFiles.length,
    }

    const starredQuickFiles = allVaultFiles.filter((item) => Boolean(item.is_starred))

    const allSearchableFiles =
        allVaultFiles.length > 0
            ? allVaultFiles.map((item) => ({
                  id: item.id,
                  name: item.name,
                  fullPath: item.path,
                  created_at: item.created_at,
                  metadata: { size: item.size_bytes ?? 0, mimetype: item.mime_type ?? null },
              }))
            : files

    const baseFilesSource =
        searchQuery.trim() && view !== 'trash'
            ? allSearchableFiles
            : files

    let filteredFiles = baseFilesSource.filter((file) =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    if (selectedCategory !== 'all') {
        filteredFiles = filteredFiles.filter((file) => getFileCategory(file.name) === selectedCategory)
    }
    if (selectedTagFilter !== 'all') {
        filteredFiles = filteredFiles.filter(
            (file) => vaultItemsByPath[getObjectPath(file)]?.tag === selectedTagFilter
        )
    }
    if (filterLargeOnly) {
        filteredFiles = filteredFiles.filter((file) => (file.metadata?.size || 0) > 10 * 1024 * 1024)
    }

    const filteredFolders = folders.filter((folder) =>
        folder.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const openFileInspector = async (file) => {
        setInspectedFile(file)
        setInspectedSignedUrl(null)
        setPreviewLoading(true)
        const url = await vault.getSignedPreviewUrl(file)
        setInspectedSignedUrl(url)
        setPreviewLoading(false)
    }

    const openStarredSidebarFile = async (vaultItem) => {
        if (!user?.id) return
        const relativePath = vaultItem.path?.startsWith(`${user.id}/`)
            ? vaultItem.path.slice(user.id.length + 1)
            : vaultItem.name
        const segments = relativePath.split('/').filter(Boolean)
        const parentSegments = segments.length > 1 ? segments.slice(0, -1) : []

        setView('files')
        setCurrentPath(parentSegments)
        const targetFile = {
            id: vaultItem.id,
            name: vaultItem.name,
            fullPath: vaultItem.path,
            metadata: { size: vaultItem.size_bytes, mimetype: vaultItem.mime_type },
            created_at: vaultItem.created_at,
        }
        await openFileInspector(targetFile)
    }

    const handleShare = (fileOrName) => {
        if (!user?.id || view === 'trash') return
        setFileToShare(getObjectPath(fileOrName))
        setShareDialogOpen(true)
    }

    const handleDelete = async (fileOrName) => {
        const deleted = await vault.deleteFile(fileOrName)
        const targetPath = getObjectPath(fileOrName)
        if (deleted && inspectedFile && getObjectPath(inspectedFile) === targetPath) {
            setInspectedFile(null)
            setInspectedSignedUrl(null)
        }
    }

    const handleRenameFile = async (fileOrOldName, newName) => {
        const oldPath = getObjectPath(fileOrOldName)
        const renamed = await vault.renameFile(fileOrOldName, newName)
        if (renamed && inspectedFile && getObjectPath(inspectedFile) === oldPath) {
            const parentPrefix = oldPath.slice(0, oldPath.lastIndexOf('/') + 1)
            setInspectedFile((prev) =>
                prev ? { ...prev, name: renamed, fullPath: `${parentPrefix}${renamed}` } : null
            )
        }
        return Boolean(renamed)
    }

    const handleDrop = async (e) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
        if (!canUploadInView) return
        await vault.uploadDroppedItems(e.dataTransfer.items, e.dataTransfer.files)
    }

    const handleCreateFolderSubmit = async (e) => {
        e.preventDefault()
        const ok = await vault.createFolder(newFolderName)
        if (ok) {
            setNewFolderName('')
            setIsCreatingFolder(false)
        }
    }

    const toggleSelectFile = (selectionKey) => {
        setSelectedFiles((prev) =>
            prev.includes(selectionKey)
                ? prev.filter((item) => item !== selectionKey)
                : [...prev, selectionKey]
        )
    }

    const toggleSelectAll = (list) => {
        const allKeys = list.map((f) => getObjectPath(f))
        if (selectedFiles.length === allKeys.length && allKeys.length > 0) {
            setSelectedFiles([])
        } else {
            setSelectedFiles(allKeys)
        }
    }

    const resolveSelectedFile = (selectionKey) => {
        return (
            filteredFiles.find((f) => getObjectPath(f) === selectionKey) ||
            files.find((f) => getObjectPath(f) === selectionKey) ||
            { name: selectionKey.split('/').pop(), fullPath: selectionKey }
        )
    }

    if (view === 'home' || !user) {
        return (
            <HomeLanding
                user={user}
                onLaunchDashboard={() => {
                    if (user) setView('overview')
                    else router.push('/login')
                }}
                onOpenPlans={() => {
                    if (user) setView('plans')
                    else document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })
                }}
            />
        )
    }

    const viewTitles = {
        overview: {
            title: 'Overview',
            desc: 'Everything you need, right where you left it.',
        },
        files: {
            title: 'My files',
            desc: 'Organize, tag, and inspect your secure vault storage.',
        },
        recent: {
            title: 'Recent',
            desc: 'Your recently created and uploaded files.',
        },
        starred: {
            title: 'Starred',
            desc: 'Your pinned favorite files.',
        },
        trash: {
            title: 'Trash',
            desc: 'Items in trash can be restored or permanently deleted.',
        },
        plans: {
            title: 'Plan & billing',
            desc: 'Room for what matters.',
        },
    }

    const emptyCopy = {
        trash: {
            title: 'Trash is empty',
            desc: 'Files you move to Trash will appear here so you can restore or purge them.',
        },
        starred: {
            title: 'No starred files yet',
            desc: 'Star important files to keep them quick to reach.',
        },
        recent: {
            title: 'No recent files yet',
            desc: 'Upload files to see your recent activity here.',
        },
        default: {
            title: 'No files here yet',
            desc: 'Upload files or drag and drop anywhere to start organizing your space.',
        },
    }
    const activeEmpty = emptyCopy[view] || emptyCopy.default

    const activeMeta = viewTitles[view] || viewTitles.overview
    const userName = (user.user_metadata?.full_name || user.email?.split('@')[0] || 'there').split(/\s+/)[0]
    const isOverviewRoot = view === 'overview' && currentPath.length === 0

    return (
        <div
            className="flex h-screen bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 font-sans overflow-hidden relative transition-colors"
            onDragOver={(e) => {
                if (!canUploadInView) return
                e.preventDefault()
                e.stopPropagation()
                setIsDragging(true)
            }}
            onDragLeave={(e) => {
                if (!canUploadInView) return
                e.preventDefault()
                e.stopPropagation()
                if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false)
            }}
            onDrop={handleDrop}
        >
            {isDragging && canUploadInView && (
                <div className="absolute inset-0 z-[70] bg-blue-500/10 dark:bg-blue-500/20 backdrop-blur-xs flex items-center justify-center p-8">
                    <div className="border-2 border-dashed border-[#2563EB] rounded-2xl p-10 flex flex-col items-center justify-center bg-white dark:bg-slate-900 shadow-2xl animate-fade-in-up">
                        <div className="p-4 bg-blue-50 dark:bg-blue-950/60 rounded-2xl mb-4 text-[#2563EB] dark:text-blue-400">
                            <CloudUpload className="w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                            Drop files to upload
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                            Saving to {currentPath.length > 0 ? currentPath[currentPath.length - 1] : 'My files'}
                        </p>
                    </div>
                </div>
            )}

            {isMobileSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-40 lg:hidden"
                    onClick={() => setIsMobileSidebarOpen(false)}
                />
            )}

            <DashboardSidebar
                user={user}
                view={view}
                setView={(nextView) => {
                    setView(nextView)
                    setSelectedFiles([])
                }}
                setCurrentPath={setCurrentPath}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                folders={folders}
                starredFiles={starredQuickFiles}
                isMobileOpen={isMobileSidebarOpen}
                setIsMobileOpen={setIsMobileSidebarOpen}
                uploading={uploading}
                fileInputRef={fileInputRef}
                onUploadChange={async (e) => {
                    await vault.uploadFileList(e.target.files)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                membership={membership}
                isNearQuota={isNearQuota}
                isUploadBlocked={isUploadBlocked}
                onOpenCreateFolder={() => setIsCreatingFolder(true)}
                onSelectStarredFile={openStarredSidebarFile}
                onOpenProfile={() => router.push('/profile')}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <DashboardHeader
                    user={user}
                    view={view}
                    currentPath={currentPath}
                    onNavigateRoot={() => {
                        setView('overview')
                        setCurrentPath([])
                        setSelectedFiles([])
                    }}
                    onNavigateFolder={(index) => {
                        setSelectedFiles([])
                        if (index < 0) {
                            setCurrentPath([])
                        } else {
                            setView('files')
                            setCurrentPath(currentPath.slice(0, index + 1))
                        }
                    }}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    theme={resolvedTheme}
                    resolvedTheme={resolvedTheme}
                    setTheme={setTheme}
                    onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
                    onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                    onOpenProfile={() => router.push('/profile')}
                    onOpenPlans={() => setView('plans')}
                    onOpenHome={() => setView('home')}
                    onSignOut={async () => {
                        await vault.signOut()
                        router.push('/login')
                    }}
                />

                <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-7 bg-[#F7F8FA] dark:bg-[#0B0F17]">
                    <div className="max-w-6xl mx-auto">
                        {isUploadBlocked && view !== 'plans' && (
                            <div className="mb-6 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/80 dark:bg-rose-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
                                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold">
                                            {isDowngradedOverQuota
                                                ? 'Your paid plan expired — storage is over the Free Starter limit'
                                                : 'Storage quota reached'}
                                        </p>
                                        <p className="text-rose-700/90 dark:text-rose-300 mt-0.5">
                                            Existing files stay safe and downloadable, but new uploads are paused ({formatFileSize(membership.storageUsedBytes)} / {formatFileSize(membership.storageLimitBytes)}). Delete unused files or upgrade your plan.
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    onClick={() => setView('plans')}
                                    className="bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs h-8 shrink-0 self-start sm:self-auto"
                                >
                                    Upgrade plan
                                </Button>
                            </div>
                        )}
                        {view === 'plans' ? (
                            <PlanBillingView
                                membership={membership}
                                redeeming={redeeming}
                                isNearQuota={isNearQuota}
                                isUploadBlocked={isUploadBlocked}
                                onRedeemPromoCode={redeemPromoCode}
                                onManageFiles={() => {
                                    setView('files')
                                    setCurrentPath([])
                                }}
                                onUploadClick={() => fileInputRef.current?.click()}
                                onSelectPaidPlan={(planName) =>
                                    addToast(`${planName} checkout is coming soon — redeem a beta promo code below to upgrade immediately.`, 'info')
                                }
                            />
                        ) : (
                            <div className="space-y-7">
                                {/* Top Greeting / View Header */}
                                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                    <div>
                                        {isOverviewRoot && mounted && (
                                            <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400 mb-1.5">
                                                {getFormattedDateEyebrow()}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-3">
                                            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 dark:text-white">
                                                {isOverviewRoot
                                                    ? `${mounted ? getTimeGreeting() : 'Welcome back'}, ${userName}`
                                                    : currentPath.length > 0
                                                      ? currentPath[currentPath.length - 1]
                                                      : activeMeta.title}
                                            </h1>
                                            {!isOverviewRoot && (
                                                <span className="text-[11px] font-medium px-2.5 py-0.5 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 rounded-full border border-slate-200/80 dark:border-slate-800">
                                                    {filteredFiles.length} {filteredFiles.length === 1 ? 'file' : 'files'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                            {activeMeta.desc}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2.5 relative">
                                        {view === 'trash' && filteredFiles.length > 0 && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={vault.emptyTrash}
                                                className="text-xs font-medium text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1.5 rounded-lg h-9"
                                            >
                                                <Trash2Icon className="w-3.5 h-3.5" /> Empty Trash
                                            </Button>
                                        )}
                                        {filterLargeOnly && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setFilterLargeOnly(false)}
                                                className="text-xs font-medium text-amber-600 border-amber-300 rounded-lg gap-1 h-9"
                                            >
                                                Large (&gt;10 MB) <X className="w-3.5 h-3.5" />
                                            </Button>
                                        )}

                                        {(view === 'overview' || view === 'files') && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    className="gap-2 border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg h-9 px-3.5 text-xs font-medium shadow-2xs"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    disabled={uploading || isUploadBlocked}
                                                >
                                                    <CloudUpload className="w-3.5 h-3.5 text-slate-500" />
                                                    {uploading ? 'Uploading...' : 'Upload files'}
                                                </Button>

                                                <div className="relative">
                                                    <Button
                                                        className="gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg h-9 px-3.5 text-xs font-medium shadow-xs"
                                                        onClick={() => setIsCreateMenuOpen((prev) => !prev)}
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                        Create new
                                                        <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                                                    </Button>

                                                    {isCreateMenuOpen && (
                                                        <>
                                                            <div
                                                                className="fixed inset-0 z-30"
                                                                onClick={() => setIsCreateMenuOpen(false)}
                                                            />
                                                            <div className="absolute right-0 top-11 w-44 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg py-1.5 z-40 animate-fade-in-up">
                                                                <button
                                                                    onClick={() => {
                                                                        setIsCreateMenuOpen(false)
                                                                        setIsCreatingFolder(true)
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                                                >
                                                                    <FolderPlus className="w-3.5 h-3.5 text-[#2563EB]" />
                                                                    New folder
                                                                </button>
                                                                <button
                                                                    disabled={isUploadBlocked}
                                                                    onClick={() => {
                                                                        setIsCreateMenuOpen(false)
                                                                        if (isUploadBlocked) {
                                                                            addToast('Storage quota reached. Delete unused files or upgrade your plan.', 'error')
                                                                            return
                                                                        }
                                                                        fileInputRef.current?.click()
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                                >
                                                                    <CloudUpload className="w-3.5 h-3.5 text-[#2563EB]" />
                                                                    Upload files
                                                                </button>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Overview Hero Bento: 3 Category Folders + Storage Overview */}
                                {isOverviewRoot && (
                                    <DashboardStatCards
                                        selectedCategory={selectedCategory}
                                        setSelectedCategory={setSelectedCategory}
                                        stats={storageSummary}
                                        membership={membership}
                                        onOpenAnalytics={() => setAnalyticsOpen(true)}
                                    />
                                )}

                                {/* Category & Tag Filter Bar */}
                                {!isOverviewRoot && (
                                    <div className="flex flex-col gap-2.5">
                                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                                            {[
                                                { id: 'all', label: 'All' },
                                                { id: 'documents', label: 'Documents' },
                                                { id: 'images', label: 'Images' },
                                                { id: 'videos', label: 'Videos' },
                                                { id: 'audio', label: 'Audio' },
                                            ].map((cat) => (
                                                <button
                                                    key={cat.id}
                                                    onClick={() => setSelectedCategory(cat.id)}
                                                    className={cn(
                                                        'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                                                        selectedCategory === cat.id
                                                            ? 'bg-[#2563EB] text-white'
                                                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
                                                    )}
                                                >
                                                    {cat.label}
                                                </button>
                                            ))}
                                        </div>

                                        {view !== 'trash' && (
                                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                                                <span className="text-[11px] font-medium text-slate-400 mr-1 flex items-center gap-1">
                                                    <Tag className="w-3 h-3" /> Tags:
                                                </span>
                                                <button
                                                    onClick={() => setSelectedTagFilter('all')}
                                                    className={cn(
                                                        'px-2.5 py-1 rounded-md font-medium text-[11px] border transition-colors bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300',
                                                        selectedTagFilter === 'all' && 'border-[#2563EB] text-[#2563EB]'
                                                    )}
                                                >
                                                    All
                                                </button>
                                                {TAG_OPTIONS.map((tag) => (
                                                    <button
                                                        key={tag.name}
                                                        onClick={() => setSelectedTagFilter(tag.name)}
                                                        className={cn(
                                                            'px-2.5 py-1 rounded-md font-medium text-[11px] border transition-colors',
                                                            selectedTagFilter === tag.name
                                                                ? 'ring-1 ring-[#2563EB] font-semibold'
                                                                : 'opacity-85 hover:opacity-100',
                                                            tag.filterClass
                                                        )}
                                                    >
                                                        {tag.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Folders Section (in My Files or Overview) */}
                                {filteredFolders.length > 0 && view !== 'trash' && (
                                    <section className="animate-fade-in-up">
                                        <div className="flex items-center justify-between mb-3">
                                            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                                Folders
                                                <span className="text-xs font-normal text-slate-400">
                                                    ({filteredFolders.length})
                                                </span>
                                            </h2>
                                            <button
                                                onClick={() => setIsCreatingFolder(true)}
                                                className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
                                            >
                                                <Plus className="w-3.5 h-3.5" /> New folder
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                            {filteredFolders.map((folder, index) => (
                                                <div
                                                    key={folder.name}
                                                    style={{ animationDelay: `${index * 30}ms` }}
                                                    className="group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 flex items-center gap-3.5 hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-xs transition-all cursor-pointer animate-fade-in-up"
                                                    onClick={() => {
                                                        setView('files')
                                                        setCurrentPath([...currentPath, folder.name])
                                                    }}
                                                >
                                                    <FolderIllustration className="w-12 h-9 shrink-0" accent="blue" />
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="font-medium text-slate-900 dark:text-slate-100 truncate text-sm">
                                                            {folder.name}
                                                        </h3>
                                                        <p className="text-[11px] text-slate-400 mt-0.5">Folder</p>
                                                    </div>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            vault.deleteFolder(folder.name)
                                                        }}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                                        title="Delete folder and its contents"
                                                    >
                                                        <Trash2Icon className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}

                                {/* Files Section */}
                                <section>
                                    <div className="flex justify-between items-center mb-3.5">
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                                {isOverviewRoot ? 'Recent files' : 'Files'}
                                            </h2>
                                            {selectedCategory !== 'all' && isOverviewRoot && (
                                                <button
                                                    onClick={() => setSelectedCategory('all')}
                                                    className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 font-medium inline-flex items-center gap-1"
                                                >
                                                    {selectedCategory}
                                                    <X className="w-3 h-3" />
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-4">
                                            {filteredFiles.length > 0 && (
                                                <button
                                                    onClick={() => toggleSelectAll(filteredFiles)}
                                                    className="text-xs font-medium text-slate-500 hover:text-[#2563EB] flex items-center gap-1.5 transition-colors"
                                                >
                                                    {selectedFiles.length === filteredFiles.length ? (
                                                        <>
                                                            <CheckSquare className="w-3.5 h-3.5 text-[#2563EB]" /> Deselect all
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Square className="w-3.5 h-3.5" /> Select all
                                                        </>
                                                    )}
                                                </button>
                                            )}

                                            {isOverviewRoot && (
                                                <button
                                                    onClick={() => setView('files')}
                                                    className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
                                                >
                                                    View all
                                                    <ArrowRight className="w-3 h-3" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {filteredFiles.length > 0 ? (
                                        viewMode === 'grid' ? (
                                            <FileGrid
                                                files={filteredFiles}
                                                view={view}
                                                selectedFiles={selectedFiles}
                                                toggleSelectFile={toggleSelectFile}
                                                getObjectPath={getObjectPath}
                                                vaultItemsByPath={vaultItemsByPath}
                                                onToggleStar={vault.toggleStar}
                                                onSetTag={vault.setFileTag}
                                                onInspect={openFileInspector}
                                                onDownload={vault.downloadFile}
                                                onShare={handleShare}
                                                onDelete={handleDelete}
                                                onRestore={vault.restoreFile}
                                            />
                                        ) : (
                                            <FileList
                                                files={filteredFiles}
                                                view={view}
                                                currentPath={currentPath}
                                                selectedFiles={selectedFiles}
                                                toggleSelectFile={toggleSelectFile}
                                                toggleSelectAll={toggleSelectAll}
                                                getObjectPath={getObjectPath}
                                                vaultItemsByPath={vaultItemsByPath}
                                                onToggleStar={vault.toggleStar}
                                                onInspect={openFileInspector}
                                                onDownload={vault.downloadFile}
                                                onShare={handleShare}
                                                onDelete={handleDelete}
                                                onRestore={vault.restoreFile}
                                            />
                                        )
                                    ) : (
                                        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 animate-fade-in-up">
                                            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto mb-3.5">
                                                <FileIcon className="w-5 h-5" />
                                            </div>
                                            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                                {activeEmpty.title}
                                            </h3>
                                            <p className="text-slate-500 dark:text-slate-400 mt-1 text-xs max-w-xs mx-auto">
                                                {activeEmpty.desc}
                                            </p>
                                            {canUploadInView && (
                                                <div className="mt-5 flex items-center justify-center gap-2.5">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setIsCreatingFolder(true)}
                                                        className="rounded-lg text-xs h-8.5 border-slate-200 dark:border-slate-700"
                                                    >
                                                        <FolderPlus className="w-3.5 h-3.5 mr-1.5 text-[#2563EB]" />
                                                        New folder
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="rounded-lg text-xs h-8.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                                                    >
                                                        <CloudUpload className="w-3.5 h-3.5 mr-1.5" />
                                                        Upload files
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </section>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            <BatchActionBar
                selectedCount={selectedFiles.length}
                onBatchDownload={async () => {
                    addToast(`Downloading ${selectedFiles.length} files...`, 'info')
                    for (const key of selectedFiles) {
                        await vault.downloadFile(resolveSelectedFile(key))
                    }
                    setSelectedFiles([])
                }}
                onBatchStar={async () => {
                    if (view !== 'trash') {
                        await vault.batchStar(selectedFiles.map(resolveSelectedFile))
                    }
                    setSelectedFiles([])
                }}
                onBatchDelete={async () => {
                    addToast(`Deleting ${selectedFiles.length} files...`, 'info')
                    for (const key of selectedFiles) {
                        await handleDelete(resolveSelectedFile(key))
                    }
                    setSelectedFiles([])
                }}
                onClear={() => setSelectedFiles([])}
            />

            {/* Create a Folder Modal */}
            <Dialog
                open={isCreatingFolder}
                onOpenChange={(open) => {
                    setIsCreatingFolder(open)
                    if (!open) setNewFolderName('')
                }}
            >
                <DialogContent className="max-w-[440px] rounded-2xl border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
                    <DialogHeader className="text-left space-y-2.5">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
                            <FolderPlus className="w-5 h-5" />
                        </div>
                        <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            Create a folder
                        </DialogTitle>
                        <DialogDescription className="text-sm text-slate-500 dark:text-slate-400">
                            Give your new folder a name to keep things organized.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateFolderSubmit} className="space-y-5 mt-1">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="folder-name"
                                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                            >
                                Folder name
                            </label>
                            <Input
                                id="folder-name"
                                placeholder="e.g. Work projects"
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                autoFocus
                                className="h-10 rounded-lg border-slate-200 dark:border-slate-700 focus-visible:ring-[#2563EB]"
                            />
                        </div>
                        <DialogFooter className="gap-2 sm:space-x-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreatingFolder(false)}
                                className="rounded-lg border-slate-200 dark:border-slate-700 h-9 text-xs font-medium"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={!newFolderName.trim()}
                                className="rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white h-9 text-xs font-medium gap-1.5"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Create folder
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ShareDialog
                isOpen={shareDialogOpen}
                onClose={() => setShareDialogOpen(false)}
                filePath={fileToShare}
                allowPasswordLinks={Boolean(membership?.rules?.allowPasswordLinks)}
            />

            <FileInspector
                key={inspectedFile ? getObjectPath(inspectedFile) : 'none'}
                file={inspectedFile}
                signedUrl={inspectedSignedUrl}
                previewLoading={previewLoading}
                isTrash={view === 'trash'}
                onClose={() => {
                    setInspectedFile(null)
                    setInspectedSignedUrl(null)
                }}
                onDownload={vault.downloadFile}
                onShare={handleShare}
                onDelete={handleDelete}
                onRename={view !== 'trash' ? handleRenameFile : null}
                onToggleStar={vault.toggleStar}
                isStarred={
                    inspectedFile
                        ? Boolean(vaultItemsByPath[getObjectPath(inspectedFile)]?.is_starred)
                        : false
                }
                currentTag={
                    inspectedFile
                        ? vaultItemsByPath[getObjectPath(inspectedFile)]?.tag || null
                        : null
                }
                onSetTag={vault.setFileTag}
                onOpenChatWithPrompt={(promptText) => {
                    window.dispatchEvent(
                        new CustomEvent('nimbus:open-chat', { detail: { prompt: promptText } })
                    )
                }}
            />

            <CommandPalette
                isOpen={commandPaletteOpen}
                onClose={() => setCommandPaletteOpen(false)}
                onToggle={() => setCommandPaletteOpen((prev) => !prev)}
                files={allSearchableFiles}
                onSelectView={(v) => setView(v)}
                onSelectFile={openFileInspector}
                onOpenProfile={() => router.push('/profile')}
                onUploadClick={() => fileInputRef.current?.click()}
                onCreateFolderClick={() => setIsCreatingFolder(true)}
            />

            <StorageAnalyticsModal
                isOpen={analyticsOpen}
                onClose={() => setAnalyticsOpen(false)}
                files={analyticsSource}
                quotaBytes={membership?.storageLimitBytes}
                usedBytes={membership?.storageUsedBytes}
                onEmptyTrash={async () => {
                    const ok = await vault.emptyTrash()
                    if (ok) setAnalyticsOpen(false)
                }}
                onFilterLargeFiles={() => {
                    setView('files')
                    setSelectedCategory('all')
                    setFilterLargeOnly(true)
                    setAnalyticsOpen(false)
                    addToast('Filtered to files larger than 10 MB', 'info')
                }}
            />
        </div>
    )
}
