'use client'

import React, { useState, useEffect } from 'react'
import {
  Search,
  LayoutDashboard,
  FolderIcon,
  Star,
  Clock,
  Trash2Icon,
  CreditCard,
  Settings,
  CloudUpload,
  FolderPlus,
  ArrowRight,
  FileIcon,
  X,
} from 'lucide-react'

export function CommandPalette({
  isOpen,
  onClose,
  onToggle,
  files = [],
  onSelectView,
  onSelectFile,
  onOpenProfile,
  onUploadClick,
  onCreateFolderClick,
}) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (onToggle) onToggle()
        else if (isOpen) onClose()
      }
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, onToggle])

  if (!isOpen) return null

  const filteredFiles = files.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()))

  const navigationCommands = [
    { label: 'Dashboard Overview', icon: LayoutDashboard, action: () => { onSelectView('overview'); onClose() } },
    { label: 'My files', icon: FolderIcon, action: () => { onSelectView('files'); onClose() } },
    { label: 'Starred files', icon: Star, action: () => { onSelectView('starred'); onClose() } },
    { label: 'Recent uploads', icon: Clock, action: () => { onSelectView('recent'); onClose() } },
    { label: 'Trash', icon: Trash2Icon, action: () => { onSelectView('trash'); onClose() } },
    { label: 'Plan & billing', icon: CreditCard, action: () => { onSelectView('plans'); onClose() } },
    { label: 'Profile & security', icon: Settings, action: () => { if (onOpenProfile) onOpenProfile(); onClose() } },
  ].filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/25 dark:bg-slate-950/60 backdrop-blur-[2px] animate-fade-in-up">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden z-10 text-slate-900 dark:text-slate-100 flex flex-col max-h-[78vh]">
        {/* Search Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search files or jump to a view..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm font-medium focus:outline-none placeholder-slate-400"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
          {query === '' && (
            <div className="flex items-center gap-2 px-1 pt-1">
              <button
                onClick={() => {
                  onUploadClick()
                  onClose()
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 font-medium flex items-center justify-center gap-2 hover:bg-blue-100/70 dark:hover:bg-blue-950 transition-colors"
              >
                <CloudUpload className="w-3.5 h-3.5" /> Upload files
              </button>
              <button
                onClick={() => {
                  onCreateFolderClick()
                  onClose()
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-[#F7F8FA] dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 font-medium flex items-center justify-center gap-2 border border-slate-200/80 dark:border-slate-700 transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5" /> New folder
              </button>
            </div>
          )}

          {navigationCommands.length > 0 && (
            <div className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Navigation
              </div>
              {navigationCommands.map((cmd, idx) => {
                const CIcon = cmd.icon
                return (
                  <button
                    key={idx}
                    onClick={cmd.action}
                    className="group w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors text-left font-medium"
                  >
                    <div className="flex items-center gap-2.5">
                      <CIcon className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB]" />
                      <span>{cmd.label}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )
              })}
            </div>
          )}

          {filteredFiles.length > 0 && (
            <div className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Files ({filteredFiles.length})
              </div>
              {filteredFiles.slice(0, 6).map((f) => (
                <button
                  key={f.name}
                  onClick={() => {
                    onSelectFile(f)
                    onClose()
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors text-left font-medium"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileIcon className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">Open</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-[#FAFBFC] dark:bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
          <span>ESC to close</span>
          <span>NimbusVault</span>
        </div>
      </div>
    </div>
  )
}
