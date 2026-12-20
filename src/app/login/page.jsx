'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import Link from 'next/link'
import { AuthLayout } from '@/components/auth-layout'

function getSafeRedirectPath(nextParam) {
    if (typeof nextParam !== 'string') return '/'
    if (!nextParam.startsWith('/') || nextParam.startsWith('//') || nextParam.startsWith('/\\')) {
        return '/'
    }
    return nextParam
}

function LoginForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [supabase] = useState(() => createClient())
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState(null)
    const [infoMessage, setInfoMessage] = useState(null)
    const [loading, setLoading] = useState(false)

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (error) {
                setError(error.message)
                setLoading(false)
                return
            }

            const nextPath = getSafeRedirectPath(searchParams.get('next'))
            router.push(nextPath)
            router.refresh()
        } catch (err) {
            setError(err.message || 'Failed to connect to authentication server.')
            setLoading(false)
        }
    }

    const handleForgotPassword = async () => {
        setError(null)
        setInfoMessage(null)
        if (!email.trim()) {
            setError('Enter your email address first to receive a password reset link.')
            return
        }
        try {
            const redirectTo =
                typeof window !== 'undefined' ? `${window.location.origin}/auth/callback?next=/profile` : undefined
            const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
            if (resetErr) {
                setError(resetErr.message)
            } else {
                setInfoMessage(`Password reset instructions sent to ${email.trim()}.`)
            }
        } catch {
            setError('Unable to send password reset email right now.')
        }
    }

    return (
        <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Email address
                </label>
                <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-10 rounded-lg border-slate-200 bg-white pl-9 text-sm focus-visible:ring-[#2563EB] dark:border-slate-700 dark:bg-slate-800"
                        required
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Password
                    </label>
                    <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] dark:text-blue-400"
                    >
                        Forgot password?
                    </button>
                </div>
                <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-10 rounded-lg border-slate-200 bg-white pl-9 pr-9 text-sm focus-visible:ring-[#2563EB] dark:border-slate-700 dark:bg-slate-800"
                        required
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">
                    <p>{error}</p>
                </div>
            )}

            {infoMessage && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <p>{infoMessage}</p>
                </div>
            )}

            <Button
                type="submit"
                className="h-10 w-full rounded-lg bg-[#2563EB] font-medium text-white hover:bg-[#1D4ED8] gap-2 shadow-xs"
                disabled={loading}
            >
                <span>{loading ? 'Signing in...' : 'Sign in'}</span>
                {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
        </form>
    )
}

export default function LoginPage() {
    return (
        <AuthLayout
            eyebrow="WELCOME BACK"
            title="Sign in to NimbusVault"
            description="Pick up right where you left off."
        >
            <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />}>
                <LoginForm />
            </Suspense>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
                New to NimbusVault?{' '}
                <Link href="/signup" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] dark:text-blue-400">
                    Create a free account
                </Link>
            </p>
        </AuthLayout>
    )
}
