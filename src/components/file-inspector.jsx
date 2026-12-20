'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  FileText,
  Image as ImageIcon,
  Video,
  FileIcon,
  DownloadIcon,
  Share2Icon,
  Trash2Icon,
  Star,
  ShieldCheck,
  Bot,
  Sparkles,
  Check,
  Pencil,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatFileSize, getFileCategory, getFileExtension, TAG_OPTIONS } from '@/utils/format'

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'json',
  'csv',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'html',
  'css',
  'yml',
  'yaml',
])

export function FileInspector({
  file,
  signedUrl,
  previewLoading,
  isTrash = false,
  onClose,
  onDownload,
  onShare,
  onDelete,
  onRename,
  onToggleStar,
  isStarred,
  currentTag,
  onSetTag,
  onOpenChatWithPrompt,
}) {
  const [activeTab, setActiveTab] = useState('details')
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(file?.name || '')
  const [textPreviewState, setTextPreviewState] = useState({ url: null, text: null })

  const ext = getFileExtension(file?.name || '')
  const category = getFileCategory(file?.name || '')
  const isImage = category === 'images'
  const isPdf = ext === 'pdf'
  const isVideo = category === 'videos'
  const isAudio = category === 'audio'
  const isText = TEXT_EXTENSIONS.has(ext)

  useEffect(() => {
    if (!file || !signedUrl || !isText) return
    if ((file.metadata?.size || 0) > 256 * 1024) return
    let cancelled = false
    fetch(signedUrl)
      .then((res) => (res.ok ? res.text() : null))
      .then((text) => {
        if (!cancelled && typeof text === 'string') {
          setTextPreviewState({ url: signedUrl, text: text.slice(0, 4000) })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [file, signedUrl, isText])

  const textPreview = textPreviewState.url === signedUrl ? textPreviewState.text : null

  if (!file) return null

  const createdDate = file.created_at
    ? new Date(file.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : 'Recently'

  const handleRenameSubmit = async (e) => {
    e.preventDefault()
    if (!onRename || !renameValue.trim() || renameValue.trim() === file.name) {
      setIsRenaming(false)
      return
    }
    const ok = await onRename(file, renameValue.trim())
    if (ok) setIsRenaming(false)
  }

  const tabs = isTrash
    ? [
        { id: 'details', label: 'Properties' },
        { id: 'ai', label: 'AI Assistant' },
      ]
    : [
        { id: 'details', label: 'Properties' },
        { id: 'security', label: 'Security & Share' },
        { id: 'ai', label: 'AI Assistant' },
      ]

  const effectiveTab = isTrash && activeTab === 'security' ? 'details' : activeTab

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white dark:bg-slate-900 border-l border-slate-200/90 dark:border-slate-800 shadow-2xl z-50 flex flex-col animate-slide-in-right">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 shrink-0">
            {isImage ? (
              <ImageIcon className="w-4 h-4" />
            ) : isPdf ? (
              <FileText className="w-4 h-4 text-rose-500" />
            ) : isVideo ? (
              <Video className="w-4 h-4 text-emerald-500" />
            ) : (
              <FileIcon className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            {isRenaming && !isTrash ? (
              <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
                <Input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="h-7 text-xs px-2 rounded-md"
                  autoFocus
                />
                <Button type="submit" size="sm" className="h-7 px-2.5 text-xs bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md">
                  Save
                </Button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {file.name}
                </h3>
                {onRename && !isTrash && (
                  <button
                    onClick={() => setIsRenaming(true)}
                    className="text-slate-400 hover:text-[#2563EB] shrink-0"
                    title="Rename file"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            <p className="text-[11px] text-slate-400 uppercase mt-0.5">
              {ext || 'FILE'} · {formatFileSize(file.metadata?.size)}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          aria-label="Close inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 dark:border-slate-800 px-5 gap-5 text-xs font-medium">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-3 relative transition-colors ${
              effectiveTab === tab.id
                ? 'text-[#2563EB] dark:text-blue-400 font-semibold'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
            {effectiveTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB] rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Preview Container */}
        <div className="rounded-xl p-3 bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center text-center">
          {previewLoading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-slate-400 text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
              <span>Loading preview...</span>
            </div>
          ) : signedUrl && isImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={signedUrl} alt={file.name} className="max-h-56 w-full object-contain rounded-lg bg-white dark:bg-slate-950" />
          ) : signedUrl && isPdf ? (
            <iframe src={signedUrl} title={file.name} className="w-full h-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white" />
          ) : signedUrl && isVideo ? (
            <video src={signedUrl} controls className="w-full max-h-56 rounded-lg bg-black" />
          ) : signedUrl && isAudio ? (
            <div className="w-full py-4 space-y-3">
              <p className="text-xs font-medium truncate">{file.name}</p>
              <audio src={signedUrl} controls className="w-full" />
            </div>
          ) : textPreview !== null ? (
            <pre className="w-full max-h-56 overflow-auto text-left text-[11px] font-mono bg-slate-950 text-slate-100 p-3 rounded-lg whitespace-pre-wrap break-words">
              {textPreview}
            </pre>
          ) : (
            <div className="py-6 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center mb-2.5">
                <FileIcon className="w-6 h-6 text-[#2563EB]" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[220px] truncate">
                {file.name}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">{formatFileSize(file.metadata?.size)}</span>
            </div>
          )}
        </div>

        {/* Details Tab */}
        {effectiveTab === 'details' && (
          <div className="space-y-5 animate-fade-in-up">
            {!isTrash && (
              <div className="space-y-2.5">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Tag
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {TAG_OPTIONS.map((t) => (
                    <button
                      key={t.name}
                      onClick={() => onSetTag(file, t.name)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border flex items-center gap-1 transition-all ${
                        currentTag === t.name
                          ? `${t.pillClass} ring-1 ring-current`
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {currentTag === t.name && <Check className="w-3 h-3" />}
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Metadata
              </label>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-400">Type</span>
                  <span className="font-medium uppercase">{ext || 'File'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-400">Exact size</span>
                  <span className="font-medium tabular-nums">{file.metadata?.size?.toLocaleString() || 0} bytes</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-400">Uploaded</span>
                  <span className="font-medium">{createdDate}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Storage bucket</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">files (private)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Security Tab */}
        {effectiveTab === 'security' && !isTrash && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                <ShieldCheck className="w-4 h-4" /> Private Access Control
              </div>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400 leading-relaxed">
                This file is stored in a private bucket scoped to your user ID via Supabase Storage RLS policies.
              </p>
            </div>

            <Button
              onClick={() => onShare(file)}
              className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-10 text-xs gap-2"
            >
              <Share2Icon className="w-3.5 h-3.5" /> Configure share link
            </Button>
          </div>
        )}

        {/* AI Tab */}
        {effectiveTab === 'ai' && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 space-y-1.5">
              <div className="flex items-center gap-2 text-[#2563EB] dark:text-blue-300 font-semibold text-xs">
                <Bot className="w-4 h-4" /> Nimbus AI Assistant
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Open the assistant with this file&apos;s name and metadata pre-filled.
              </p>
            </div>

            <Button
              onClick={() =>
                onOpenChatWithPrompt(
                  `Help me organize or explain best practices for a ${ext || 'vault'} file named "${file.name}" (${formatFileSize(file.metadata?.size)}).`
                )
              }
              className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-10 text-xs gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ask AI about this file
            </Button>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className={`p-4 border-t border-slate-100 dark:border-slate-800 grid ${isTrash ? 'grid-cols-2' : 'grid-cols-3'} gap-2 bg-[#FAFBFC] dark:bg-slate-950/40`}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDownload(file)}
          className="rounded-lg font-medium gap-1.5 text-xs h-9 border-slate-200 dark:border-slate-700"
        >
          <DownloadIcon className="w-3.5 h-3.5" /> Download
        </Button>

        {!isTrash && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onToggleStar(file)}
            className={`rounded-lg font-medium gap-1.5 text-xs h-9 border-slate-200 dark:border-slate-700 ${
              isStarred ? 'text-amber-600 border-amber-200 bg-amber-50/50 dark:bg-amber-950/20' : ''
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
            {isStarred ? 'Starred' : 'Star'}
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => onDelete(file)}
          className="rounded-lg font-medium gap-1.5 text-xs h-9 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
        >
          <Trash2Icon className="w-3.5 h-3.5" /> {isTrash ? 'Delete permanently' : 'Delete'}
        </Button>
      </div>
    </div>
  )
}
