'use client'

import React from 'react'
import {
  X,
  HardDrive,
  Trash2Icon,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatFileSize, getFileCategory, STORAGE_QUOTA_BYTES } from '@/utils/format'

export function StorageAnalyticsModal({
  isOpen,
  onClose,
  files = [],
  quotaBytes = STORAGE_QUOTA_BYTES,
  usedBytes = null,
  onEmptyTrash,
  onFilterLargeFiles,
}) {
  if (!isOpen) return null

  const getSize = (f) => f.size_bytes ?? f.metadata?.size ?? 0
  const computedTotal = files.reduce((acc, file) => acc + getSize(file), 0)
  const totalSize = typeof usedBytes === 'number' ? usedBytes : computedTotal
  const effectiveQuota = Math.max(quotaBytes || STORAGE_QUOTA_BYTES, 1)
  const usagePercentage = Math.min((totalSize / effectiveQuota) * 100, 100)

  const docsFiles = files.filter((f) => getFileCategory(f.name) === 'documents')
  const imgsFiles = files.filter((f) => getFileCategory(f.name) === 'images')
  const vidsFiles = files.filter((f) => getFileCategory(f.name) === 'videos')
  const audioFiles = files.filter((f) => getFileCategory(f.name) === 'audio')

  const docsSize = docsFiles.reduce((acc, f) => acc + getSize(f), 0)
  const imgsSize = imgsFiles.reduce((acc, f) => acc + getSize(f), 0)
  const vidsSize = vidsFiles.reduce((acc, f) => acc + getSize(f), 0)
  const audioSize = audioFiles.reduce((acc, f) => acc + getSize(f), 0)
  const otherSize = Math.max(0, totalSize - (docsSize + imgsSize + vidsSize + audioSize))

  const largeFiles = files.filter((f) => getSize(f) > 10 * 1024 * 1024)

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/25 dark:bg-slate-950/60 backdrop-blur-[2px] animate-fade-in-up">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden z-10 text-slate-900 dark:text-slate-100 p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Storage analytics</h3>
              <p className="text-xs text-slate-400">Capacity breakdown &amp; cleanup tools</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Bar */}
        <div className="rounded-xl p-4 bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="font-medium text-xs">Storage health</span>
            </div>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              Optimal
            </span>
          </div>

          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-500">Used capacity</span>
            <span className="font-semibold tabular-nums">
              {formatFileSize(totalSize)} / {formatFileSize(effectiveQuota)} ({Math.round(usagePercentage)}%)
            </span>
          </div>

          <div className="w-full bg-slate-200/80 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden flex">
            <div className="bg-[#2563EB] h-full" style={{ width: `${(imgsSize / effectiveQuota) * 100}%` }} />
            <div className="bg-amber-500 h-full" style={{ width: `${(docsSize / effectiveQuota) * 100}%` }} />
            <div className="bg-emerald-500 h-full" style={{ width: `${(vidsSize / effectiveQuota) * 100}%` }} />
            <div className="bg-violet-500 h-full" style={{ width: `${(audioSize / effectiveQuota) * 100}%` }} />
            <div className="bg-slate-400 h-full" style={{ width: `${(otherSize / effectiveQuota) * 100}%` }} />
          </div>
        </div>

        {/* Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-[#2563EB]">
              <ImageIcon className="w-3.5 h-3.5" /> Images
            </div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatFileSize(imgsSize)}</div>
            <div className="text-[11px] text-slate-400">{imgsFiles.length} files</div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-amber-600">
              <FileText className="w-3.5 h-3.5" /> Documents
            </div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatFileSize(docsSize)}</div>
            <div className="text-[11px] text-slate-400">{docsFiles.length} files</div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-emerald-600">
              <Video className="w-3.5 h-3.5" /> Videos
            </div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatFileSize(vidsSize)}</div>
            <div className="text-[11px] text-slate-400">{vidsFiles.length} files</div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-violet-600">
              <Music className="w-3.5 h-3.5" /> Audio
            </div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatFileSize(audioSize)}</div>
            <div className="text-[11px] text-slate-400">{audioFiles.length} files</div>
          </div>
        </div>

        {/* Optimization Actions */}
        <div className="space-y-2.5 pt-1">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cleanup actions</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Trash2Icon className="w-4 h-4 text-rose-500" />
                <div>
                  <div className="text-xs font-medium">Empty Trash</div>
                  <div className="text-[11px] text-slate-400">Permanently remove deleted files</div>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={onEmptyTrash}
                className="text-xs rounded-lg font-medium border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 h-8"
              >
                Purge Trash
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <div>
                  <div className="text-xs font-medium">Large files (&gt; 10 MB)</div>
                  <div className="text-[11px] text-slate-400">{largeFiles.length} large files in your vault</div>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={onFilterLargeFiles} className="text-xs rounded-lg font-medium h-8">
                Filter large
              </Button>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <Button onClick={onClose} className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg px-5 h-9 text-xs">
            Done
          </Button>
        </div>
      </div>
    </div>
  )
}
