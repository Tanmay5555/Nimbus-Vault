import {
    FileIcon,
    FileText,
    Image as ImageIcon,
    Video,
    Music,
    Code2,
    Archive,
    FileSpreadsheet,
} from 'lucide-react'
import { getFileExtension } from '@/utils/format'

export function getFileIconAndColor(fileName) {
    const ext = getFileExtension(fileName)

    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 shadow-xs"><ImageIcon className="w-6 h-6" /></div>,
            badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
            glowColor: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
            extLabel: ext.toUpperCase() || 'IMG',
        }
    }
    if (ext === 'pdf') {
        return {
            icon: <div className="p-3 bg-red-500/10 text-red-600 dark:text-red-400 rounded-2xl border border-red-200 dark:border-red-900/50 shadow-xs"><FileText className="w-6 h-6" /></div>,
            badge: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-300 dark:border-red-800',
            glowColor: 'hover:border-red-500/50 hover:shadow-red-500/10',
            extLabel: 'PDF',
        }
    }
    if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl border border-blue-200 dark:border-blue-900/50 shadow-xs"><FileText className="w-6 h-6" /></div>,
            badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800',
            glowColor: 'hover:border-blue-500/50 hover:shadow-blue-500/10',
            extLabel: ext.toUpperCase(),
        }
    }
    if (['xlsx', 'csv', 'xls'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-2xl border border-teal-200 dark:border-teal-900/50 shadow-xs"><FileSpreadsheet className="w-6 h-6" /></div>,
            badge: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-800',
            glowColor: 'hover:border-teal-500/50 hover:shadow-teal-500/10',
            extLabel: ext.toUpperCase(),
        }
    }
    if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-2xl border border-purple-200 dark:border-purple-900/50 shadow-xs"><Video className="w-6 h-6" /></div>,
            badge: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800',
            glowColor: 'hover:border-purple-500/50 hover:shadow-purple-500/10',
            extLabel: 'VIDEO',
        }
    }
    if (['mp3', 'wav', 'flac', 'ogg'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-200 dark:border-amber-900/50 shadow-xs"><Music className="w-6 h-6" /></div>,
            badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800',
            glowColor: 'hover:border-amber-500/50 hover:shadow-amber-500/10',
            extLabel: 'AUDIO',
        }
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 rounded-2xl border border-fuchsia-200 dark:border-fuchsia-900/50 shadow-xs"><Archive className="w-6 h-6" /></div>,
            badge: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-800',
            glowColor: 'hover:border-fuchsia-500/50 hover:shadow-fuchsia-500/10',
            extLabel: 'ZIP',
        }
    }
    if (['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'md'].includes(ext)) {
        return {
            icon: <div className="p-3 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 rounded-2xl border border-cyan-200 dark:border-cyan-900/50 shadow-xs"><Code2 className="w-6 h-6" /></div>,
            badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800',
            glowColor: 'hover:border-cyan-500/50 hover:shadow-cyan-500/10',
            extLabel: 'CODE',
        }
    }
    return {
        icon: <div className="p-3 bg-slate-500/10 text-slate-600 dark:text-slate-400 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs"><FileIcon className="w-6 h-6" /></div>,
        badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800',
        glowColor: 'hover:border-slate-400/50',
        extLabel: ext.toUpperCase() || 'FILE',
    }
}
