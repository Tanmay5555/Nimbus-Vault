'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format, addDays } from 'date-fns'
import { CalendarIcon, Loader2, Copy, Check, Lock, Clock, Eye, EyeOff, Share2 } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useToast } from '@/components/ui/toast'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

export function ShareDialog({ filePath, isOpen, onClose, allowPasswordLinks = false }) {
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [expiresAt, setExpiresAt] = useState(null)
    const [isPasswordEnabled, setIsPasswordEnabled] = useState(false)
    const [loading, setLoading] = useState(false)
    const [generatedLink, setGeneratedLink] = useState(null)
    const [errorMessage, setErrorMessage] = useState(null)
    const [copied, setCopied] = useState(false)
    const { addToast } = useToast()

    const handleCreateShare = async () => {
        if (isPasswordEnabled && password.trim().length < 4) {
            const msg = 'Password must be at least 4 characters.'
            setErrorMessage(msg)
            addToast(msg, 'error')
            return
        }

        setLoading(true)
        setErrorMessage(null)
        try {
            const response = await fetch('/api/share/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    filePath,
                    password: isPasswordEnabled ? password : null,
                    expiresAt: expiresAt ? expiresAt.toISOString() : null,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to create share link')
            }

            setGeneratedLink(data.shareUrl)
            addToast('Share link created successfully!', 'success')
        } catch (error) {
            const msg = error.message || 'Failed to create share link'
            setErrorMessage(msg)
            addToast(msg, 'error')
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = () => {
        if (!generatedLink) return
        navigator.clipboard.writeText(generatedLink)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
        addToast('Link copied to clipboard!', 'success')
    }

    const reset = () => {
        setGeneratedLink(null)
        setPassword('')
        setShowPassword(false)
        setExpiresAt(null)
        setIsPasswordEnabled(false)
        setErrorMessage(null)
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && reset()}>
            <DialogContent className="sm:max-w-[440px] bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl p-6 shadow-xl">
                <DialogHeader className="text-left space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
                        <Share2 className="w-5 h-5" />
                    </div>
                    <DialogTitle className="text-lg font-semibold">Share file link</DialogTitle>
                    <DialogDescription className="text-sm text-slate-500 dark:text-slate-400">
                        Create a private link for{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                            {filePath?.split('/').pop()}
                        </span>
                    </DialogDescription>
                </DialogHeader>

                {!generatedLink ? (
                    <div className="space-y-5 py-2">
                        {/* Password Protection (Feature-Gated by Plan) */}
                        <div className="flex items-center justify-between space-x-2 bg-[#F7F8FA] dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                            <div className="flex flex-col gap-0.5">
                                <Label htmlFor="password-mode" className="font-medium flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200">
                                    <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
                                    Password protection
                                    {!allowPasswordLinks && (
                                        <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 text-[10px] font-semibold">
                                            Pro+
                                        </span>
                                    )}
                                </Label>
                                <span className="text-[11px] text-slate-400">
                                    {allowPasswordLinks
                                        ? 'Require password before opening'
                                        : 'Upgrade to Pro Vault or Enterprise to password-lock links'}
                                </span>
                            </div>
                            <Switch
                                id="password-mode"
                                checked={allowPasswordLinks && isPasswordEnabled}
                                disabled={!allowPasswordLinks}
                                onCheckedChange={(checked) => {
                                    if (allowPasswordLinks) setIsPasswordEnabled(checked)
                                }}
                            />
                        </div>

                        {allowPasswordLinks && isPasswordEnabled && (
                            <div className="pl-3.5 border-l-2 border-[#2563EB] space-y-1.5 animate-fade-in-up">
                                <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">Set password</Label>
                                <div className="relative">
                                    <Input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Enter at least 4 characters"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 pr-10 h-9 text-xs rounded-lg"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                    >
                                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Expiry Date */}
                        <div className="flex flex-col gap-2.5">
                            <Label className="font-medium flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200">
                                <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                                Link expiration
                            </Label>

                            <div className="flex gap-2">
                                {[
                                    { label: '24 hours', days: 1 },
                                    { label: '7 days', days: 7 },
                                    { label: '30 days', days: 30 },
                                ].map((preset) => (
                                    <Button
                                        key={preset.days}
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-xs rounded-lg flex-1 border-slate-200 dark:border-slate-700 hover:border-[#2563EB] h-8 font-medium"
                                        onClick={() => setExpiresAt(addDays(new Date(), preset.days))}
                                    >
                                        {preset.label}
                                    </Button>
                                ))}
                            </div>

                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            'w-full justify-start text-left font-normal rounded-lg border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800/50 h-9 text-xs',
                                            !expiresAt && 'text-slate-400'
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-3.5 w-3.5 text-[#2563EB]" />
                                        {expiresAt ? format(expiresAt, 'PPP') : <span>Custom expiration date...</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0 z-50 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xl">
                                    <Calendar
                                        mode="single"
                                        selected={expiresAt}
                                        onSelect={setExpiresAt}
                                        initialFocus
                                        disabled={(date) => date < new Date()}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        {errorMessage && (
                            <p className="text-xs text-rose-600 font-medium bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg p-2.5">
                                {errorMessage}
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="py-4 space-y-4">
                        <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-center">
                            <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Check className="w-5 h-5" />
                            </div>
                            <h3 className="font-semibold text-emerald-900 dark:text-emerald-300 text-sm">Share link ready</h3>
                            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                                Anyone with this link can access the file according to your settings.
                            </p>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Input
                                value={generatedLink}
                                readOnly
                                className="bg-[#F7F8FA] dark:bg-slate-800 font-mono text-xs border-slate-200 dark:border-slate-700 rounded-lg h-9"
                            />
                            <Button
                                size="icon"
                                onClick={copyToClipboard}
                                className={cn(
                                    'shrink-0 rounded-lg h-9 w-9 transition-colors text-white',
                                    copied ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                                )}
                            >
                                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </Button>
                        </div>
                    </div>
                )}

                <DialogFooter className="sm:justify-end gap-2">
                    {!generatedLink ? (
                        <>
                            <Button type="button" variant="outline" onClick={reset} className="rounded-lg h-9 text-xs font-medium border-slate-200 dark:border-slate-700">
                                Cancel
                            </Button>
                            <Button type="button" onClick={handleCreateShare} disabled={loading} className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-9 px-4 text-xs">
                                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                                Generate link
                            </Button>
                        </>
                    ) : (
                        <Button type="button" onClick={reset} className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-9 px-5 text-xs">
                            Done
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
