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
            icon: (
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
                    <ImageIcon className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-blue-50 text-[#2563EB] border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
            glowColor: 'hover:border-blue-300 dark:hover:border-blue-800',
            extLabel: ext.toUpperCase() || 'IMG',
        }
    }
    if (ext === 'pdf') {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
            glowColor: 'hover:border-rose-300 dark:hover:border-rose-800',
            extLabel: 'PDF',
        }
    }
    if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
            glowColor: 'hover:border-amber-300 dark:hover:border-amber-800',
            extLabel: ext.toUpperCase(),
        }
    }
    if (['xlsx', 'csv', 'xls'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <FileSpreadsheet className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
            glowColor: 'hover:border-emerald-300 dark:hover:border-emerald-800',
            extLabel: ext.toUpperCase(),
        }
    }
    if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Video className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
            glowColor: 'hover:border-emerald-300 dark:hover:border-emerald-800',
            extLabel: 'VIDEO',
        }
    }
    if (['mp3', 'wav', 'flac', 'ogg'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                    <Music className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
            glowColor: 'hover:border-violet-300 dark:hover:border-violet-800',
            extLabel: 'AUDIO',
        }
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Archive className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Archive className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
            glowColor: 'hover:border-indigo-300 dark:hover:border-indigo-800',
            extLabel: 'ZIP',
        }
    }
    if (['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'md'].includes(ext)) {
        return {
            icon: (
                <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                    <Code2 className="w-4 h-4" />
                </div>
            ),
            largeIcon: (
                <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                    <Code2 className="w-6 h-6" />
                </div>
            ),
            badge: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800',
            glowColor: 'hover:border-cyan-300 dark:hover:border-cyan-800',
            extLabel: 'CODE',
        }
    }
    return {
        icon: (
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
                <FileIcon className="w-4 h-4" />
            </div>
        ),
        largeIcon: (
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center">
                <FileIcon className="w-6 h-6" />
            </div>
        ),
        badge: 'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        glowColor: 'hover:border-slate-300 dark:hover:border-slate-700',
        extLabel: ext.toUpperCase() || 'FILE',
    }
}
