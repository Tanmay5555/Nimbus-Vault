'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { FileIcon, Download, Lock, AlertCircle, Loader2, ShieldCheck } from 'lucide-react'
import { useParams } from 'next/navigation'
import { format } from 'date-fns'
import { BrandMark } from '@/components/brand-mark'

export default function SharePage() {
    const params = useParams()
    const token = params.token

    const [loading, setLoading] = useState(true)
    const [metadata, setMetadata] = useState(null)
    const [error, setError] = useState(null)
    const [password, setPassword] = useState('')
    const [downloading, setDownloading] = useState(false)
    const [passwordError, setPasswordError] = useState(null)

    useEffect(() => {
        if (!token) return

        const fetchMetadata = async () => {
            setLoading(true)
            setError(null)
            try {
                const res = await fetch(`/api/share/${token}`)
                const data = await res.json()

                if (!res.ok) {
                    setError(data.error || 'This share link is invalid or has expired.')
                    return
                }

                setMetadata(data)
            } catch {
                setError('Unable to reach the server to load this shared file.')
            } finally {
                setLoading(false)
            }
        }

        fetchMetadata()
    }, [token])

    const handleDownload = async (e) => {
        e.preventDefault()
        setDownloading(true)
        setPasswordError(null)

        try {
            const res = await fetch('/api/share/access', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            })

            const data = await res.json()

            if (!res.ok) {
                if (res.status === 401) {
                    setPasswordError(data.error || 'Incorrect password')
                } else {
                    setError(data.error || 'Failed to unlock file download.')
                }
                return
            }

            if (!data.downloadUrl) {
                setError('Download URL was not provided by the server.')
                return
            }

            const link = document.createElement('a')
            link.href = data.downloadUrl
            link.download = metadata?.fileName || 'shared-file'
            document.body.appendChild(link)
            link.click()
            link.remove()
        } catch {
            setPasswordError('Network error while verifying file access. Please try again.')
        } finally {
            setDownloading(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17]">
                <Loader2 className="w-7 h-7 animate-spin text-[#2563EB]" />
            </div>
        )
    }

    if (error || !metadata) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17] p-4">
                <Card className="w-full max-w-md border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
                    <CardHeader>
                        <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/60 rounded-xl flex items-center justify-center mb-3 text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            Link unavailable
                        </CardTitle>
                        <CardDescription className="text-slate-500 dark:text-slate-400 text-sm">
                            {error || 'Share metadata unavailable.'}
                        </CardDescription>
                    </CardHeader>
                    <CardFooter>
                        <Button variant="outline" className="w-full rounded-lg h-9 text-xs font-medium" onClick={() => window.location.reload()}>
                            Try again
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 p-4 font-sans">
            <Link href="/" className="mb-7 focus:outline-none">
                <BrandMark size="lg" />
            </Link>

            <Card className="w-full max-w-md shadow-sm border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden">
                <CardHeader className="text-center pb-2 pt-7">
                    <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 rounded-2xl flex items-center justify-center mx-auto mb-3.5 text-[#2563EB]">
                        <FileIcon className="w-7 h-7" />
                    </div>
                    <CardTitle className="text-lg font-semibold break-all">{metadata.fileName}</CardTitle>
                    <CardDescription className="text-slate-500 dark:text-slate-400 text-xs">
                        Shared privately ·{' '}
                        {metadata.expiresAt ? `Expires ${format(new Date(metadata.expiresAt), 'PP')}` : 'No expiration date'}
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4 pt-3">
                    {metadata.isPasswordProtected ? (
                        <form onSubmit={handleDownload} className="space-y-2">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
                                Password required
                            </label>
                            <Input
                                type="password"
                                placeholder="Enter access password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`bg-[#F7F8FA] dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg h-10 text-sm ${
                                    passwordError ? 'border-rose-500' : ''
                                }`}
                            />
                            {passwordError && <p className="text-xs text-rose-500">{passwordError}</p>}
                        </form>
                    ) : (
                        <div className="text-center text-xs text-slate-500 dark:text-slate-400 p-3 bg-[#F7F8FA] dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            This file is ready for download.
                        </div>
                    )}
                </CardContent>

                <CardFooter className="pb-7">
                    <Button
                        className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium h-10 rounded-lg text-sm"
                        onClick={handleDownload}
                        disabled={downloading}
                    >
                        {downloading ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                            <Download className="w-4 h-4 mr-2" />
                        )}
                        {downloading ? 'Verifying access...' : 'Download file'}
                    </Button>
                </CardFooter>
            </Card>

            <p className="mt-7 text-xs text-center text-slate-400 dark:text-slate-500">
                Your space for what matters · NimbusVault
            </p>
        </div>
    )
}
