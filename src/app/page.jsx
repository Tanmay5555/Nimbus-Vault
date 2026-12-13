'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
    CloudUpload,
    ChevronRight,
    FolderIcon,
    FolderPlus,
    FileIcon,
    BarChart3,
    Trash2Icon,
    Tag,
    CheckSquare,
    Square,
    X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/utils/cn'
import { getFileCategory, STORAGE_QUOTA_BYTES, TAG_OPTIONS } from '@/utils/format'
import { useVaultFiles } from '@/hooks/use-vault-files'
import { useTimeGradient } from '@/components/providers/time-gradient-provider'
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

export default function Dashboard() {
    const router = useRouter()
    const { addToast } = useToast()
    const { theme, setTheme } = useTheme()
    const { timeTheme } = useTimeGradient()

    const [view, setView] = useState('home')
    const [viewMode, setViewMode] = useState('grid')
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('all')
    const [selectedTagFilter, setSelectedTagFilter] = useState('all')
    const [filterLargeOnly, setFilterLargeOnly] = useState(false)
    const [showDashboardStats, setShowDashboardStats] = useState(true)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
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

    const vault = useVaultFiles({ view, addToast })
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

    const analyticsSource = allVaultFiles.length > 0 ? allVaultFiles : files
    const getItemSize = (item) => item.size_bytes ?? item.metadata?.size ?? 0

    const docsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'documents')
    const imgsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'images')
    const vidsFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'videos')
    const audioFiles = analyticsSource.filter((f) => getFileCategory(f.name) === 'audio')

    const totalSize = analyticsSource.reduce((acc, file) => acc + getItemSize(file), 0)
    const storageSummary = {
        totalSize,
        usagePercentage: Math.min((totalSize / STORAGE_QUOTA_BYTES) * 100, 100),
        docsSize: docsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        imgsSize: imgsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        vidsSize: vidsFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        audioSize: audioFiles.reduce((acc, f) => acc + getItemSize(f), 0),
        docsCount: docsFiles.length,
        imgsCount: imgsFiles.length,
        vidsCount: vidsFiles.length,
        audioCount: audioFiles.length,
    }

    let filteredFiles = files.filter((file) =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    if (selectedCategory !== 'all') {
        filteredFiles = filteredFiles.filter((file) => getFileCategory(file.name) === selectedCategory)
    }
    if (selectedTagFilter !== 'all') {
        filteredFiles = filteredFiles.filter(
            (file) => vaultItemsByPath[getObjectPath(file.name)]?.tag === selectedTagFilter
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
        const url = await vault.getSignedPreviewUrl(file.name)
        setInspectedSignedUrl(url)
        setPreviewLoading(false)
    }

    const handleShare = (fileName) => {
        if (!user?.id) return
        setFileToShare(getObjectPath(fileName))
        setShareDialogOpen(true)
    }

    const handleDelete = async (fileName) => {
        const deleted = await vault.deleteFile(fileName)
        if (deleted && inspectedFile?.name === fileName) {
            setInspectedFile(null)
            setInspectedSignedUrl(null)
        }
    }

    const handleRenameFile = async (oldName, newName) => {
        const renamed = await vault.renameFile(oldName, newName)
        if (renamed && inspectedFile?.name === oldName) {
            setInspectedFile((prev) => (prev ? { ...prev, name: renamed } : null))
        }
        return Boolean(renamed)
    }

    const handleDrop = async (e) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
        await vault.uploadDroppedItems(e.dataTransfer.items)
    }

    const handleCreateFolderSubmit = async (e) => {
        e.preventDefault()
        const ok = await vault.createFolder(newFolderName)
        if (ok) {
            setNewFolderName('')
            setIsCreatingFolder(false)
        }
    }

    const toggleSelectFile = (fileName) => {
        setSelectedFiles((prev) =>
            prev.includes(fileName) ? prev.filter((name) => name !== fileName) : [...prev, fileName]
        )
    }

    const toggleSelectAll = (list) => {
        if (selectedFiles.length === list.length && list.length > 0) {
            setSelectedFiles([])
        } else {
            setSelectedFiles(list.map((f) => f.name))
        }
    }

    if (view === 'home' || !user) {
        return (
            <HomeLanding
                user={user}
                onLaunchDashboard={() => {
                    if (user) setView('files')
                    else router.push('/login')
                }}
            />
        )
    }

    const viewTitles = {
        files: { title: 'Cloud Explorer', desc: 'Organize, tag, and inspect your secure vault storage' },
        recent: { title: 'Recent Files', desc: 'Your recently created and uploaded files' },
        starred: { title: 'Starred Files', desc: 'Your pinned favorite files' },
        trash: { title: 'Trash', desc: 'Items in trash can be restored or permanently deleted' },
    }
    const activeMeta = viewTitles[view] || viewTitles.files

    return (
        <div
            className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden relative transition-colors duration-300"
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
            onDragLeave={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false)
            }}
            onDrop={handleDrop}
        >
            {isDragging && (
                <div className="absolute inset-0 z-[70] bg-orange-500/10 dark:bg-orange-500/20 backdrop-blur-md flex items-center justify-center p-8">
                    <div className="border-4 border-dashed border-orange-500 rounded-3xl p-12 flex flex-col items-center justify-center bg-white dark:bg-slate-900 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 bg-orange-100 dark:bg-orange-950/60 rounded-full mb-6 text-orange-600 dark:text-orange-400">
                            <CloudUpload className="w-16 h-16 animate-bounce" />
                        </div>
                        <h3 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mb-2">Drop files to Upload</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-lg">
                            They will be saved to {currentPath.length > 0 ? currentPath[currentPath.length - 1] : 'Home'}
                        </p>
                    </div>
                </div>
            )}

            {isMobileSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
                    onClick={() => setIsMobileSidebarOpen(false)}
                />
            )}

            <DashboardSidebar
                view={view}
                setView={setView}
                setCurrentPath={setCurrentPath}
                isMobileOpen={isMobileSidebarOpen}
                setIsMobileOpen={setIsMobileSidebarOpen}
                uploading={uploading}
                fileInputRef={fileInputRef}
                onUploadChange={async (e) => {
                    await vault.uploadFileList(e.target.files)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                timeTheme={timeTheme}
                storageSummary={storageSummary}
                onOpenAnalytics={() => setAnalyticsOpen(true)}
                onOpenProfile={() => router.push('/profile')}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <DashboardHeader
                    user={user}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    theme={theme}
                    setTheme={setTheme}
                    onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
                    onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                    onOpenProfile={() => router.push('/profile')}
                    onSignOut={async () => {
                        await vault.signOut()
                        router.push('/login')
                    }}
                />

                <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50 dark:bg-slate-950">
                    <nav className="flex items-center text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6 space-x-2">
                        <button
                            onClick={() => { setView('files'); setCurrentPath([]) }}
                            className="hover:text-orange-600 dark:hover:text-orange-400 font-semibold transition-colors"
                        >
                            Home
                        </button>
                        {currentPath.map((folder, index) => (
                            <div key={index} className="flex items-center">
                                <ChevronRight className="w-4 h-4 mx-1 text-slate-300 dark:text-slate-700" />
                                <button
                                    onClick={() => { setView('files'); setCurrentPath(currentPath.slice(0, index + 1)) }}
                                    className={cn(
                                        'hover:text-orange-600 dark:hover:text-orange-400 transition-colors',
                                        index === currentPath.length - 1 && 'font-bold text-slate-900 dark:text-slate-100 pointer-events-none'
                                    )}
                                >
                                    {folder}
                                </button>
                            </div>
                        ))}
                    </nav>

                    <div className="mb-6 flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-3">
                                    {activeMeta.title}
                                    <span className="text-xs font-bold px-2.5 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full border border-orange-200 dark:border-orange-900/50">
                                        {filteredFiles.length} items
                                    </span>
                                </h1>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">{activeMeta.desc}</p>
                            </div>

                            <div className="flex items-center gap-2">
                                {view === 'trash' && filteredFiles.length > 0 && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={vault.emptyTrash}
                                        className="text-xs font-semibold text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1.5 rounded-xl"
                                    >
                                        <Trash2Icon className="w-4 h-4" /> Empty Trash
                                    </Button>
                                )}
                                {filterLargeOnly && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setFilterLargeOnly(false)}
                                        className="text-xs font-semibold text-amber-600 border-amber-300 rounded-xl gap-1"
                                    >
                                        Large (&gt;10 MB) <X className="w-3.5 h-3.5" />
                                    </Button>
                                )}
                                {view === 'files' && (
                                    <>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowDashboardStats(!showDashboardStats)}
                                            className="text-xs font-semibold text-slate-600 dark:text-slate-300 gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800"
                                        >
                                            <BarChart3 className="w-4 h-4 text-orange-500" />
                                            {showDashboardStats ? 'Hide Stats' : 'Show Stats'}
                                        </Button>

                                        {!isCreatingFolder ? (
                                            <Button
                                                variant="outline"
                                                className="gap-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-xl"
                                                onClick={() => setIsCreatingFolder(true)}
                                            >
                                                <FolderPlus className="w-4 h-4 text-orange-500" /> New Folder
                                            </Button>
                                        ) : (
                                            <form onSubmit={handleCreateFolderSubmit} className="flex items-center gap-2 max-w-sm bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md">
                                                <Input
                                                    placeholder="Folder Name"
                                                    value={newFolderName}
                                                    onChange={(e) => setNewFolderName(e.target.value)}
                                                    autoFocus
                                                    className="h-9 text-xs border-slate-200 dark:border-slate-700"
                                                />
                                                <Button type="submit" size="sm" className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold">Create</Button>
                                                <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreatingFolder(false)} className="rounded-xl text-xs">Cancel</Button>
                                            </form>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {view === 'files' && currentPath.length === 0 && showDashboardStats && (
                            <DashboardStatCards
                                selectedCategory={selectedCategory}
                                setSelectedCategory={setSelectedCategory}
                                stats={storageSummary}
                            />
                        )}

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                                {[
                                    { id: 'all', label: 'All Categories' },
                                    { id: 'documents', label: 'Documents' },
                                    { id: 'images', label: 'Images' },
                                    { id: 'videos', label: 'Videos' },
                                    { id: 'audio', label: 'Audio' },
                                ].map((cat) => (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={cn(
                                            'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
                                            selectedCategory === cat.id
                                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                                        )}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
                                    <Tag className="w-3 h-3" /> Tags:
                                </span>
                                <button
                                    onClick={() => setSelectedTagFilter('all')}
                                    className={cn(
                                        'px-2.5 py-1 rounded-lg font-semibold text-[11px] border transition-all bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300',
                                        selectedTagFilter === 'all' ? 'ring-2 ring-orange-500 font-bold' : 'opacity-80 hover:opacity-100'
                                    )}
                                >
                                    All Tags
                                </button>
                                {TAG_OPTIONS.map((tag) => (
                                    <button
                                        key={tag.name}
                                        onClick={() => setSelectedTagFilter(tag.name)}
                                        className={cn(
                                            'px-2.5 py-1 rounded-lg font-semibold text-[11px] border transition-all',
                                            selectedTagFilter === tag.name ? 'ring-2 ring-orange-500 font-bold' : 'opacity-80 hover:opacity-100',
                                            tag.filterClass
                                        )}
                                    >
                                        {tag.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {filteredFolders.length > 0 && view !== 'trash' && (
                        <section className="mb-8 animate-fade-in-up">
                            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                <FolderIcon className="w-3.5 h-3.5 text-orange-500" /> Folders ({filteredFolders.length})
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {filteredFolders.map((folder, index) => (
                                    <div
                                        key={folder.name}
                                        style={{ animationDelay: `${index * 40}ms` }}
                                        className="group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-4 hover:shadow-lg hover:border-orange-500/50 transition-all cursor-pointer animate-fade-in-up"
                                        onClick={() => { setView('files'); setCurrentPath([...currentPath, folder.name]) }}
                                    >
                                        <div className="p-3 rounded-xl bg-orange-500/10 text-orange-500 border border-orange-200 dark:border-orange-900/50">
                                            <FolderIcon className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-slate-800 dark:text-slate-200 truncate text-sm">{folder.name}</h3>
                                            <p className="text-xs text-slate-400">Directory</p>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                vault.deleteFolder(folder.name)
                                            }}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Delete folder and its contents"
                                        >
                                            <Trash2Icon className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    <section>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <FileIcon className="w-3.5 h-3.5 text-blue-500" /> Files ({filteredFiles.length})
                            </h2>
                            {filteredFiles.length > 0 && (
                                <button
                                    onClick={() => toggleSelectAll(filteredFiles)}
                                    className="text-xs font-bold text-slate-500 hover:text-orange-500 flex items-center gap-1 transition-colors"
                                >
                                    {selectedFiles.length === filteredFiles.length ? (
                                        <><CheckSquare className="w-4 h-4 text-orange-500" /> Deselect All</>
                                    ) : (
                                        <><Square className="w-4 h-4" /> Select All</>
                                    )}
                                </button>
                            )}
                        </div>

                        {viewMode === 'grid' ? (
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
                        )}

                        {filteredFiles.length === 0 && (
                            <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-8 shadow-xs animate-fade-in-up">
                                <div className="inline-block p-4 bg-orange-50 dark:bg-orange-950/40 text-orange-500 rounded-full mb-4">
                                    <CloudUpload className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">No files found</h3>
                                <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Upload files or drag and drop anywhere on the screen</p>
                            </div>
                        )}
                    </section>
                </main>
            </div>

            <BatchActionBar
                selectedCount={selectedFiles.length}
                onBatchDownload={async () => {
                    addToast(`Downloading ${selectedFiles.length} files...`, 'info')
                    for (const fileName of selectedFiles) {
                        await vault.downloadFile(fileName)
                    }
                    setSelectedFiles([])
                }}
                onBatchStar={async () => {
                    await vault.batchStar(selectedFiles)
                    setSelectedFiles([])
                }}
                onBatchDelete={async () => {
                    addToast(`Deleting ${selectedFiles.length} files...`, 'info')
                    for (const fileName of selectedFiles) {
                        await handleDelete(fileName)
                    }
                    setSelectedFiles([])
                }}
                onClear={() => setSelectedFiles([])}
            />

            <ShareDialog
                isOpen={shareDialogOpen}
                onClose={() => setShareDialogOpen(false)}
                filePath={fileToShare}
            />

            <FileInspector
                key={inspectedFile?.name || 'none'}
                file={inspectedFile}
                signedUrl={inspectedSignedUrl}
                previewLoading={previewLoading}
                onClose={() => { setInspectedFile(null); setInspectedSignedUrl(null) }}
                onDownload={vault.downloadFile}
                onShare={handleShare}
                onDelete={handleDelete}
                onRename={view !== 'trash' ? handleRenameFile : null}
                onToggleStar={vault.toggleStar}
                isStarred={inspectedFile ? Boolean(vaultItemsByPath[getObjectPath(inspectedFile.name)]?.is_starred) : false}
                currentTag={inspectedFile ? (vaultItemsByPath[getObjectPath(inspectedFile.name)]?.tag || null) : null}
                onSetTag={vault.setFileTag}
                onOpenChatWithPrompt={(promptText) => {
                    window.dispatchEvent(new CustomEvent('nimbus:open-chat', { detail: { prompt: promptText } }))
                }}
            />

            <CommandPalette
                isOpen={commandPaletteOpen}
                onClose={() => setCommandPaletteOpen(false)}
                onToggle={() => setCommandPaletteOpen((prev) => !prev)}
                files={files}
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
                onEmptyTrash={async () => {
                    const ok = await vault.emptyTrash()
                    if (ok) setAnalyticsOpen(false)
                }}
                onFilterLargeFiles={() => {
                    setSelectedCategory('all')
                    setFilterLargeOnly(true)
                    setAnalyticsOpen(false)
                    addToast('Filtered to files larger than 10 MB', 'info')
                }}
            />
        </div>
    )
}
