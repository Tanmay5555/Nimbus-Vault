import { describe, it, expect } from 'vitest'
import {
    sanitizeSegment,
    validateFileName,
    validateStorageFilePath,
    validateUploadFile,
    validateAvatarFile,
    MAX_FILE_SIZE_BYTES,
    MAX_AVATAR_SIZE_BYTES,
} from '@/utils/validation'

describe('sanitizeSegment', () => {
    it('accepts valid filenames and trims whitespace', () => {
        expect(sanitizeSegment('  report-2026.pdf  ')).toEqual({
            valid: true,
            value: 'report-2026.pdf',
            error: null,
        })
    })

    it('rejects traversal, slashes, empty strings, and control characters', () => {
        expect(sanitizeSegment('')).toMatchObject({ valid: false })
        expect(sanitizeSegment('.')).toMatchObject({ valid: false })
        expect(sanitizeSegment('..')).toMatchObject({ valid: false })
        expect(sanitizeSegment('foo/bar')).toMatchObject({ valid: false })
        expect(sanitizeSegment('foo\\bar')).toMatchObject({ valid: false })
        expect(sanitizeSegment('bad\x00name.txt')).toMatchObject({ valid: false })
    })
})

describe('validateStorageFilePath', () => {
    const userId = 'user-123'

    it('accepts paths scoped to the authenticated user', () => {
        expect(validateStorageFilePath('/user-123/docs/spec.pdf', userId)).toBe('user-123/docs/spec.pdf')
        expect(validateStorageFilePath('user-123/file.png', userId)).toBe('user-123/file.png')
    })

    it('rejects cross-user paths, traversal, trash, avatars, and placeholder files', () => {
        expect(validateStorageFilePath('other-user/secret.pdf', userId)).toBeNull()
        expect(validateStorageFilePath('user-123/../other-user/secret.pdf', userId)).toBeNull()
        expect(validateStorageFilePath('user-123/.emptyFolderPlaceholder', userId)).toBeNull()
        expect(validateStorageFilePath('user-123/.trash/123-secret.pdf', userId)).toBeNull()
        expect(validateStorageFilePath('user-123/avatars/avatar.png', userId)).toBeNull()
        expect(validateStorageFilePath('user-123', userId)).toBeNull()
    })
})

describe('validateFileName & validateUploadFile', () => {
    it('accepts safe documents under 50 MB and extensionless names matching blocked extensions', () => {
        expect(validateUploadFile({ name: 'notes.pdf', size: 1024 })).toEqual({
            valid: true,
            fileName: 'notes.pdf',
            error: null,
        })
        expect(validateUploadFile({ name: 'sys', size: 512 })).toEqual({
            valid: true,
            fileName: 'sys',
            error: null,
        })
    })

    it('blocks dangerous executable extensions on upload and rename, and oversized files', () => {
        expect(validateUploadFile({ name: 'payload.exe', size: 500 })).toMatchObject({ valid: false })
        expect(validateUploadFile({ name: 'script.ps1', size: 500 })).toMatchObject({ valid: false })
        expect(validateFileName('renamed.exe')).toMatchObject({ valid: false })
        expect(validateUploadFile({ name: 'huge.zip', size: MAX_FILE_SIZE_BYTES + 1 })).toMatchObject({ valid: false })
    })
})

describe('validateAvatarFile', () => {
    it('accepts valid image MIME types under 5 MB', () => {
        expect(validateAvatarFile({ name: 'avatar.png', type: 'image/png', size: 100_000 })).toEqual({
            valid: true,
            error: null,
        })
    })

    it('rejects non-image MIME types and files over 5 MB', () => {
        expect(validateAvatarFile({ name: 'doc.pdf', type: 'application/pdf', size: 1000 })).toMatchObject({ valid: false })
        expect(validateAvatarFile({ name: 'big.png', type: 'image/png', size: MAX_AVATAR_SIZE_BYTES + 1 })).toMatchObject({ valid: false })
    })
})
