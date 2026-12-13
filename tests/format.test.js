import { describe, it, expect } from 'vitest'
import { formatFileSize, getFileCategory, getFileExtension } from '@/utils/format'

describe('format utilities', () => {
    it('formats byte sizes cleanly', () => {
        expect(formatFileSize(0)).toBe('0 KB')
        expect(formatFileSize(1024)).toBe('1 KB')
        expect(formatFileSize(1024 * 1024 * 2.5)).toBe('2.5 MB')
    })

    it('extracts lowercase extensions and handles extensionless names', () => {
        expect(getFileExtension('Report.PDF')).toBe('pdf')
        expect(getFileExtension('README')).toBe('')
    })

    it('maps filenames to storage categories', () => {
        expect(getFileCategory('notes.pdf')).toBe('documents')
        expect(getFileCategory('photo.webp')).toBe('images')
        expect(getFileCategory('demo.mp4')).toBe('videos')
        expect(getFileCategory('track.mp3')).toBe('audio')
        expect(getFileCategory('bundle.zip')).toBe('archives')
        expect(getFileCategory('app.jsx')).toBe('code')
        expect(getFileCategory('data.bin')).toBe('other')
    })
})
