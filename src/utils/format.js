export const STORAGE_QUOTA_BYTES = 1 * 1024 * 1024 * 1024 // 1 GB Free Starter default

export const TAG_OPTIONS = [
    {
        name: 'Important',
        pillClass: 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-300',
        filterClass: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-300',
        dotClass: 'bg-red-500',
        swatchBg: '#ef444420',
        swatchText: '#ef4444',
    },
    {
        name: 'Work',
        pillClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-300',
        filterClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-300',
        dotClass: 'bg-blue-500',
        swatchBg: '#3b82f620',
        swatchText: '#3b82f6',
    },
    {
        name: 'Personal',
        pillClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-300',
        filterClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-300',
        dotClass: 'bg-emerald-500',
        swatchBg: '#10b98120',
        swatchText: '#10b981',
    },
    {
        name: 'Draft',
        pillClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-300',
        filterClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-300',
        dotClass: 'bg-amber-500',
        swatchBg: '#f59e0b20',
        swatchText: '#f59e0b',
    },
]

const DOC_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'csv', 'xlsx', 'xls', 'rtf'])
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'])
const VIDEO_EXTS = new Set(['mp4', 'mov', 'avi', 'mkv', 'webm'])
const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'ogg'])
const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz'])
const CODE_EXTS = new Set(['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'md', 'yml', 'yaml'])

export function getFileExtension(fileName = '') {
    if (typeof fileName !== 'string') return ''
    const parts = fileName.split('.')
    if (parts.length < 2) return ''
    return parts.pop().toLowerCase()
}

export function getFileCategory(fileName = '') {
    const ext = getFileExtension(fileName)
    if (DOC_EXTS.has(ext)) return 'documents'
    if (IMAGE_EXTS.has(ext)) return 'images'
    if (VIDEO_EXTS.has(ext)) return 'videos'
    if (AUDIO_EXTS.has(ext)) return 'audio'
    if (ARCHIVE_EXTS.has(ext)) return 'archives'
    if (CODE_EXTS.has(ext)) return 'code'
    return 'other'
}

export function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return '0 KB'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}
