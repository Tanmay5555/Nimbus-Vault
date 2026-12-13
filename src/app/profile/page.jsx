'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Camera, ArrowLeft, Loader2, User, Mail, ShieldCheck, Key } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import { validateAvatarFile } from '@/utils/validation'

export default function ProfilePage() {
    const [supabase] = useState(() => createClient())
    const router = useRouter()
    const { addToast } = useToast()
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [fullName, setFullName] = useState('')
    const [avatarUrl, setAvatarUrl] = useState(null)
    const [uploading, setUploading] = useState(false)
    const [updating, setUpdating] = useState(false)
    const [resettingPassword, setResettingPassword] = useState(false)
    const fileInputRef = useRef(null)

    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                router.push('/login')
                return
            }
            setUser(user)
            setFullName(user.user_metadata?.full_name || '')
            if (user.user_metadata?.avatar_path) {
                const { data: signed } = await supabase.storage
                    .from('files')
                    .createSignedUrl(user.user_metadata.avatar_path, 3600)
                setAvatarUrl(signed?.signedUrl || null)
            } else {
                setAvatarUrl(user.user_metadata?.avatar_url || null)
            }
            setLoading(false)
        }
        getUser()
    }, [router, supabase])

    const handleUpdateProfile = async (e) => {
        e.preventDefault()
        setUpdating(true)

        const { error } = await supabase.auth.updateUser({
            data: { full_name: fullName }
        })

        if (error) {
            addToast('Error updating profile', 'error')
            console.error(error)
        } else {
            addToast('Profile updated successfully!', 'success')
        }
        setUpdating(false)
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

        const { error: uploadError } = await supabase.storage
            .from('files')
            .upload(filePath, file)

        if (uploadError) {
            setAvatarUrl(previousAvatar)
            addToast(`Failed to upload avatar: ${uploadError.message || 'Upload error'}`, 'error')
            setUploading(false)
            return
        }

        const { data: signedData } = await supabase.storage
            .from('files')
            .createSignedUrl(filePath, 3600)

        const { error: updateError } = await supabase.auth.updateUser({
            data: { avatar_path: filePath }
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
        setUploading(false)
    }

    const handlePasswordReset = async () => {
        if (!user?.email) return
        setResettingPassword(true)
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
        setResettingPassword(false)
    }

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-orange-500">
                <Loader2 className="animate-spin w-8 h-8" />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8 transition-colors duration-300">
            <div className="max-w-2xl mx-auto">
                <Button
                    variant="ghost"
                    className="mb-6 gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-900"
                    onClick={() => router.push('/')}
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Dashboard
                </Button>

                <div className="mb-8">
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">Profile Settings</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your personal information, avatar, and account preferences.</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
                    <div className="flex flex-col items-center mb-8">
                        <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                            <div className="w-28 h-28 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-4 border-white dark:border-slate-700 shadow-xl relative">
                                {avatarUrl ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-400 to-amber-600 text-white text-4xl font-extrabold">
                                        {(fullName?.[0] || user?.email?.[0])?.toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="w-8 h-8 text-white" />
                            </div>
                            {uploading && (
                                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center z-10">
                                    <Loader2 className="w-8 h-8 text-white animate-spin" />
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
                        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 font-medium">Click image to upload new avatar</p>
                    </div>

                    <form onSubmit={handleUpdateProfile} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                <Mail className="w-4 h-4 text-slate-400" /> Email Address
                            </label>
                            <Input
                                value={user?.email || ''}
                                disabled
                                className="bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 font-medium"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                <User className="w-4 h-4 text-slate-400" /> Full Name
                            </label>
                            <Input
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Enter your full name"
                                className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:border-orange-500"
                            />
                        </div>

                        <div className="pt-4">
                            <Button
                                type="submit"
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold h-11 rounded-xl shadow-md"
                                disabled={updating}
                            >
                                {updating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Account Security Info Card */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-green-500" /> Security & Authentication
                    </h3>
                    <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-3">
                                <Key className="w-5 h-5 text-orange-500" />
                                <div>
                                    <p className="font-semibold text-slate-900 dark:text-slate-100">Password</p>
                                    <p className="text-xs text-slate-400">Managed by Supabase Auth</p>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl border-slate-300 dark:border-slate-700"
                                disabled={resettingPassword}
                                onClick={handlePasswordReset}
                            >
                                {resettingPassword ? 'Sending...' : 'Reset Password'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

