'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Camera, ArrowLeft, Loader2, User, Mail, ShieldCheck, Key, AlertCircle } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import { validateAvatarFile } from '@/utils/validation'
import { BrandMark } from '@/components/brand-mark'

export default function ProfilePage() {
    const [supabase] = useState(() => createClient())
    const router = useRouter()
    const { addToast } = useToast()
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(null)
    const [fullName, setFullName] = useState('')
    const [avatarUrl, setAvatarUrl] = useState(null)
    const [uploading, setUploading] = useState(false)
    const [updating, setUpdating] = useState(false)
    const [resettingPassword, setResettingPassword] = useState(false)
    const fileInputRef = useRef(null)

    const loadProfile = useCallback(async () => {
        setLoading(true)
        setLoadError(null)
        try {
            const {
                data: { user: activeUser },
                error,
            } = await supabase.auth.getUser()

            if (error) {
                if (/Auth session missing/i.test(error.message || '')) {
                    router.push('/login?next=/profile')
                    return
                }
                setLoadError(error.message || 'Failed to load account details.')
                return
            }

            if (!activeUser) {
                router.push('/login?next=/profile')
                return
            }

            setUser(activeUser)
            setFullName(activeUser.user_metadata?.full_name || '')
            if (activeUser.user_metadata?.avatar_path) {
                const { data: signed } = await supabase.storage
                    .from('files')
                    .createSignedUrl(activeUser.user_metadata.avatar_path, 3600)
                setAvatarUrl(signed?.signedUrl || null)
            } else {
                setAvatarUrl(activeUser.user_metadata?.avatar_url || null)
            }
        } catch {
            setLoadError('Unable to reach the authentication server. Please check your connection.')
        } finally {
            setLoading(false)
        }
    }, [router, supabase])

    useEffect(() => {
        loadProfile()
    }, [loadProfile])

    const handleUpdateProfile = async (e) => {
        e.preventDefault()
        const trimmedName = fullName.trim()
        if (!trimmedName) {
            addToast('Full name cannot be empty.', 'error')
            return
        }
        if (trimmedName.length > 100) {
            addToast('Full name cannot exceed 100 characters.', 'error')
            return
        }

        setUpdating(true)
        try {
            const { error } = await supabase.auth.updateUser({
                data: { full_name: trimmedName },
            })

            if (error) {
                addToast(`Error updating profile: ${error.message}`, 'error')
            } else {
                setFullName(trimmedName)
                addToast('Profile updated successfully!', 'success')
            }
        } catch {
            addToast('Network error while updating profile.', 'error')
        } finally {
            setUpdating(false)
        }
    }

    const handleAvatarUpload = async (e) => {
        if (!e.target.files || e.target.files.length === 0) return

        const file = e.target.files[0]
        const validation = validateAvatarFile(file)
        if (!validation.valid) {
            addToast(validation.error, 'error')
            return
        }

        setUploading(true)
        const previousAvatar = avatarUrl
        const previewUrl = URL.createObjectURL(file)
        setAvatarUrl(previewUrl)

        const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png'
        const fileName = `avatar-${Date.now()}.${fileExt}`
        const filePath = `${user.id}/avatars/${fileName}`

        try {
            const { error: uploadError } = await supabase.storage.from('files').upload(filePath, file)

            if (uploadError) {
                setAvatarUrl(previousAvatar)
                addToast(`Failed to upload avatar: ${uploadError.message || 'Upload error'}`, 'error')
                return
            }

            const { data: signedData } = await supabase.storage
                .from('files')
                .createSignedUrl(filePath, 3600)

            const { error: updateError } = await supabase.auth.updateUser({
                data: { avatar_path: filePath },
            })

            if (updateError) {
                setAvatarUrl(previousAvatar)
                addToast('Failed to save avatar metadata', 'error')
            } else {
                if (signedData?.signedUrl) {
                    setAvatarUrl(signedData.signedUrl)
                }
                addToast('Avatar updated successfully!', 'success')
            }
        } catch {
            setAvatarUrl(previousAvatar)
            addToast('Network error while uploading avatar.', 'error')
        } finally {
            setUploading(false)
        }
    }

    const handlePasswordReset = async () => {
        if (!user?.email) return
        setResettingPassword(true)
        try {
            const redirectTo =
                typeof window !== 'undefined' ? `${window.location.origin}/auth/callback?next=/profile` : undefined

            const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
                redirectTo,
            })

            if (error) {
                addToast(`Failed to send reset email: ${error.message}`, 'error')
            } else {
                addToast(`Password reset email sent to ${user.email}`, 'success')
            }
        } catch {
            addToast('Network error while requesting password reset.', 'error')
        } finally {
            setResettingPassword(false)
        }
    }

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17] text-[#2563EB]">
                <Loader2 className="animate-spin w-7 h-7" />
            </div>
        )
    }

    if (loadError) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17] p-4">
                <div className="max-w-md w-full rounded-2xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-6 text-center space-y-4">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
                        <AlertCircle className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Could not load profile
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{loadError}</p>
                    <div className="flex gap-2 justify-center">
                        <Button variant="outline" size="sm" onClick={() => router.push('/')} className="rounded-lg text-xs">
                            Back home
                        </Button>
                        <Button size="sm" onClick={loadProfile} className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs">
                            Try again
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
            <header className="h-14 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8 flex items-center justify-between">
                <button onClick={() => router.push('/')} className="focus:outline-none">
                    <BrandMark size="sm" />
                </button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                    onClick={() => router.push('/')}
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to workspace
                </Button>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-8 sm:py-10 space-y-6">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400">
                        Account
                    </p>
                    <h1 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight mt-1">
                        Profile &amp; security
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Manage your personal details, avatar, and password settings.
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
                    <div className="flex flex-col items-center mb-7">
                        <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                            <div className="w-24 h-24 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 relative">
                                {avatarUrl ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-[#2563EB] text-white text-3xl font-semibold">
                                        {(fullName?.[0] || user?.email?.[0])?.toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <div className="absolute inset-0 bg-slate-900/45 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="w-6 h-6 text-white" />
                            </div>
                            {uploading && (
                                <div className="absolute inset-0 bg-slate-900/60 rounded-full flex items-center justify-center z-10">
                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                </div>
                            )}
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarUpload}
                            disabled={uploading}
                        />
                        <p className="mt-2.5 text-xs text-slate-400">Click avatar to upload a new photo</p>
                    </div>

                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email address
                            </label>
                            <Input
                                value={user?.email || ''}
                                disabled
                                className="bg-[#F7F8FA] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 h-10 rounded-lg text-sm"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400" /> Full name
                            </label>
                            <Input
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Enter your full name"
                                className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus-visible:ring-[#2563EB] h-10 rounded-lg text-sm"
                            />
                        </div>

                        <div className="pt-2">
                            <Button
                                type="submit"
                                className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium h-10 rounded-lg text-sm"
                                disabled={updating}
                            >
                                {updating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                Save changes
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Security Card */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" /> Security &amp; authentication
                    </h3>
                    <div className="flex items-center justify-between p-4 bg-[#F7F8FA] dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <Key className="w-4 h-4 text-[#2563EB]" />
                            <div>
                                <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Password</p>
                                <p className="text-[11px] text-slate-400">Managed by Supabase Auth</p>
                            </div>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-lg border-slate-200 dark:border-slate-700 text-xs h-8.5 font-medium"
                            disabled={resettingPassword}
                            onClick={handlePasswordReset}
                        >
                            {resettingPassword ? 'Sending...' : 'Reset password'}
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    )
}
