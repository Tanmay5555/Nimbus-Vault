'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import Link from 'next/link'
import { AuthLayout } from '@/components/auth-layout'

export default function SignupPage() {
    const router = useRouter()
    const [supabase] = useState(() => createClient())
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [fullName, setFullName] = useState('')
    const [acceptedTerms, setAcceptedTerms] = useState(true)
    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState(null)

    const handleSignup = async (e) => {
        e.preventDefault()
        if (!acceptedTerms) {
            setError('Please agree to the Terms of Service and Privacy Policy to continue.')
            return
        }
        if (password.length < 8) {
            setError('Password must be at least 8 characters.')
            return
        }
        setLoading(true)
        setError(null)
        setMessage(null)

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: typeof location !== 'undefined' ? `${location.origin}/auth/callback` : '',
                    data: {
                        full_name: fullName,
                    },
                },
            })

            if (error) {
                setError(error.message)
            } else if (data?.session) {
                setMessage('Account created successfully! Redirecting...')
                setTimeout(() => {
                    router.push('/')
                    router.refresh()
                }, 1000)
            } else {
                setMessage('Account created! Please check your email to confirm your address before signing in.')
            }
        } catch (err) {
            setError(err.message || 'Failed to connect to authentication server.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthLayout
            eyebrow="A FRESH START"
            title="Create your account"
            description="Your files deserve a little more breathing room."
        >
            <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-1.5">
                    <label htmlFor="full-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Your name
                    </label>
                    <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            id="full-name"
                            type="text"
                            placeholder="Bella Morgan"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="h-10 rounded-lg border-slate-200 bg-white pl-9 text-sm focus-visible:ring-[#2563EB] dark:border-slate-700 dark:bg-slate-800"
                            required
                        />
                    </div>
                </div>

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
                    <label htmlFor="password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Password
                    </label>
                    <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="At least 8 characters"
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

                <label className="flex items-start gap-2 pt-0.5 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    <span>
                        I agree to the <span className="font-medium text-slate-700 dark:text-slate-200">Terms of Service</span> and{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">Privacy Policy</span>
                    </span>
                </label>

                {error && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">
                        <p>{error}</p>
                    </div>
                )}

                {message && <p className="text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">{message}</p>}

                <Button
                    type="submit"
                    className="h-10 w-full rounded-lg bg-[#2563EB] font-medium text-white hover:bg-[#1D4ED8] gap-2 shadow-xs"
                    disabled={loading}
                >
                    <span>{loading ? 'Creating account...' : 'Create my account'}</span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] dark:text-blue-400">
                    Sign in
                </Link>
            </p>
        </AuthLayout>
    )
}
