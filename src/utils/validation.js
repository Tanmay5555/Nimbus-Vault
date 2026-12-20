import { PLAN_RULES } from '@/config/plans'

export const MAX_FILE_SIZE_BYTES = PLAN_RULES.free.maxFileSizeBytes // 50 MB default
export const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_NAME_LENGTH = 255

const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f]/
const BLOCKED_EXTENSIONS = new Set([
    'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'pif', 'vbs', 'vbe', 'ps1', 'dll', 'sys',
])
const ALLOWED_AVATAR_MIME_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
])

function getSafeExtension(fileName) {
    const dotIndex = fileName.lastIndexOf('.')
    if (dotIndex <= 0 || dotIndex === fileName.length - 1) return ''
    return fileName.slice(dotIndex + 1).toLowerCase()
}

export function sanitizeSegment(rawName) {
    if (typeof rawName !== 'string') {
        return { valid: false, value: '', error: 'Name must be a string.' }
    }

    const trimmed = rawName.trim()
    if (!trimmed) {
        return { valid: false, value: '', error: 'Name cannot be empty.' }
    }

    if (trimmed.length > MAX_NAME_LENGTH) {
        return { valid: false, value: '', error: `Name cannot exceed ${MAX_NAME_LENGTH} characters.` }
    }

    if (
        trimmed === '.' ||
        trimmed === '..' ||
        trimmed.includes('/') ||
        trimmed.includes('\\') ||
        CONTROL_CHARS_REGEX.test(trimmed)
    ) {
        return {
            valid: false,
            value: '',
            error: 'Name contains invalid characters (slashes, "..", or control characters).',
        }
    }

    return { valid: true, value: trimmed, error: null }
}

export function validateStorageFilePath(filePath, userId) {
    if (typeof filePath !== 'string' || !userId) return null

    const normalized = filePath.replace(/^\/+/, '').trim()
    if (
        !normalized ||
        normalized.includes('..') ||
        normalized.includes('\\') ||
        CONTROL_CHARS_REGEX.test(normalized)
    ) {
        return null
    }

    const segments = normalized.split('/')
    if (segments.some((seg) => !seg || seg === '.' || seg === '..')) return null
    if (segments[0] !== userId || segments.length < 2) return null
    if (segments[1] === '.trash' || segments[1] === 'avatars') return null

    const fileName = segments[segments.length - 1]
    if (fileName === '.emptyFolderPlaceholder') return null

    return normalized
}

export function validateFileName(rawName) {
    const nameCheck = sanitizeSegment(rawName)
    if (!nameCheck.valid) {
        return { valid: false, fileName: '', error: nameCheck.error }
    }

    const ext = getSafeExtension(nameCheck.value)
    if (ext && BLOCKED_EXTENSIONS.has(ext)) {
        return {
            valid: false,
            fileName: '',
            error: `File type ".${ext}" is blocked for security reasons.`,
        }
    }

    return { valid: true, fileName: nameCheck.value, error: null }
}

export function validateUploadFile(file, maxFileSizeBytes = MAX_FILE_SIZE_BYTES) {
    if (!file || typeof file.name !== 'string') {
        return { valid: false, error: 'Invalid file selected.' }
    }

    const nameCheck = validateFileName(file.name)
    if (!nameCheck.valid) {
        return { valid: false, error: nameCheck.error }
    }

    if (typeof file.size !== 'number' || Number.isNaN(file.size) || !Number.isFinite(file.size) || file.size <= 0) {
        return { valid: false, error: 'File must be greater than 0 bytes.' }
    }

    if (file.size > maxFileSizeBytes) {
        const limitMb = Math.round(maxFileSizeBytes / (1024 * 1024))
        return {
            valid: false,
            error: `File "${nameCheck.fileName}" exceeds the ${limitMb} MB limit for your plan.`,
        }
    }

    return { valid: true, fileName: nameCheck.fileName, error: null }
}

export function validateAvatarFile(file) {
    if (!file || typeof file.name !== 'string') {
        return { valid: false, error: 'Invalid image file.' }
    }

    if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
        return {
            valid: false,
            error: 'Avatar must be a JPEG, PNG, WebP, or GIF image.',
        }
    }

    if (file.size <= 0 || file.size > MAX_AVATAR_SIZE_BYTES) {
        return {
            valid: false,
            error: 'Avatar image must be smaller than 5 MB.',
        }
    }

    return { valid: true, error: null }
}
