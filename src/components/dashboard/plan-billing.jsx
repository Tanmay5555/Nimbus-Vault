'use client'

import { useState } from 'react'
import { ArrowRight, Check, Cloud, CloudUpload, HardDrive, Loader2, Ticket } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/utils/cn'
import { formatFileSize } from '@/utils/format'
import { MEMBERSHIP_PLANS } from '@/utils/plans'

export function PlanBillingView({
    membership,
    redeeming,
    isNearQuota,
    isUploadBlocked,
    onRedeemPromoCode,
    onManageFiles,
    onUploadClick,
    onSelectPaidPlan,
}) {
    const [billingCycle, setBillingCycle] = useState('yearly')
    const [promoCode, setPromoCode] = useState('')

    const activeTier = membership?.tier || 'free'
    const activeStatus = membership?.status || 'active'
    const activeRules = membership?.rules
    const usedBytes = membership?.storageUsedBytes ?? 0
    const limitBytes = membership?.storageLimitBytes ?? 1073741824
    const usagePercentage = Math.min((usedBytes / Math.max(limitBytes, 1)) * 100, 100)
    const validUntilLabel = membership?.validUntil
        ? new Date(membership.validUntil).toLocaleDateString()
        : null

    const handleRedeem = async (e) => {
        e.preventDefault()
        if (!onRedeemPromoCode || !promoCode.trim()) return
        const ok = await onRedeemPromoCode(promoCode)
        if (ok) setPromoCode('')
    }

    return (
        <div className="space-y-8 animate-fade-in-up">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400">
                        Your space
                    </p>
                    <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 dark:text-white mt-1">
                        Plan &amp; billing
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Room for what matters — manage your storage tier, single-file limits, and promo codes.
                    </p>
                </div>

                <Button
                    variant="outline"
                    onClick={onUploadClick}
                    disabled={isUploadBlocked}
                    className="gap-2 rounded-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-9 text-xs font-medium self-start sm:self-auto"
                >
                    <CloudUpload className="w-3.5 h-3.5" />
                    Upload
                </Button>
            </div>

            {/* Current Plan Banner */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] flex items-center justify-center shrink-0">
                        <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">
                            Current plan
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                {activeRules?.name || 'Free Starter'}
                            </h2>
                            <span
                                className={cn(
                                    'px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide',
                                    activeStatus === 'expired'
                                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                                        : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                                )}
                            >
                                {activeStatus}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {formatFileSize(limitBytes)} total · Up to {formatFileSize(activeRules?.maxFileSizeBytes)} per file
                            {validUntilLabel ? ` · Valid until ${validUntilLabel}` : ''}
                        </p>
                    </div>
                </div>

                <div className="w-full md:w-72 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Storage used</span>
                        <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                            {formatFileSize(usedBytes)} / {formatFileSize(limitBytes)}
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                            className={cn(
                                'h-full rounded-full transition-all duration-500',
                                isUploadBlocked ? 'bg-rose-500' : isNearQuota ? 'bg-amber-500' : 'bg-[#2563EB]'
                            )}
                            style={{ width: `${Math.max(usagePercentage, usedBytes > 0 ? 2 : 0)}%` }}
                        />
                    </div>
                    <div className="flex justify-end">
                        <button
                            onClick={onManageFiles}
                            className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
                        >
                            Manage files
                            <ArrowRight className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Promo / Beta Code Redemption */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] flex items-center justify-center shrink-0">
                        <Ticket className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                            Redeem a promo or beta code
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Unlock Pro Vault (50 GB) or Enterprise Vault (500 GB) instantly.
                        </p>
                    </div>
                </div>
                <form onSubmit={handleRedeem} className="flex items-center gap-2 w-full sm:w-auto">
                    <Input
                        placeholder="Enter promo code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        className="h-9 text-xs rounded-lg border-slate-200 dark:border-slate-700 sm:w-48 uppercase"
                    />
                    <Button
                        type="submit"
                        disabled={redeeming || !promoCode.trim()}
                        className="h-9 px-4 text-xs font-medium bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg shrink-0"
                    >
                        {redeeming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Redeem'}
                    </Button>
                </form>
            </div>

            {/* Plan Comparison */}
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400">
                            Simple, honest plans
                        </p>
                        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white mt-1">
                            Find your fit
                        </h2>
                    </div>

                    <div className="inline-flex items-center p-1 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 self-start sm:self-auto">
                        <button
                            onClick={() => setBillingCycle('monthly')}
                            className={cn(
                                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                                billingCycle === 'monthly'
                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            )}
                        >
                            Monthly
                        </button>
                        <button
                            onClick={() => setBillingCycle('yearly')}
                            className={cn(
                                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5',
                                billingCycle === 'yearly'
                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            )}
                        >
                            Yearly
                            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Save 20%
                            </span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {MEMBERSHIP_PLANS.map((plan) => {
                        const isCurrent = activeTier === plan.id
                        return (
                            <div
                                key={plan.id}
                                className={cn(
                                    'relative rounded-2xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between transition-all',
                                    plan.popular
                                        ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20 shadow-xs'
                                        : 'border-slate-200/80 dark:border-slate-800'
                                )}
                            >
                                {plan.popular && (
                                    <span className="absolute -top-2.5 right-5 px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10px] font-semibold tracking-wide uppercase">
                                        Most popular
                                    </span>
                                )}
                                {isCurrent && (
                                    <span className="absolute top-5 right-5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-semibold tracking-wide uppercase">
                                        Current
                                    </span>
                                )}

                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                        {plan.name}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {plan.tagline}
                                    </p>

                                    <div className="mt-5 flex items-baseline gap-1">
                                        <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                                            {billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice}
                                        </span>
                                        <span className="text-xs text-slate-400">/month</span>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                                        <HardDrive className="w-3.5 h-3.5 text-[#2563EB]" />
                                        {plan.storage}
                                    </div>

                                    <ul className="mt-4 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                                        {plan.features.map((feat) => (
                                            <li key={feat} className="flex items-start gap-2">
                                                <Check className="w-3.5 h-3.5 text-[#2563EB] mt-0.5 shrink-0" />
                                                <span>{feat}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <Button
                                    disabled={isCurrent}
                                    onClick={() => onSelectPaidPlan(plan.name)}
                                    variant={plan.popular ? 'default' : 'outline'}
                                    className={cn(
                                        'mt-6 w-full rounded-lg h-9 text-xs font-medium',
                                        plan.popular
                                            ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                                            : 'border-slate-200 dark:border-slate-700'
                                    )}
                                >
                                    {isCurrent ? 'Current plan' : `Upgrade to ${plan.name}`}
                                </Button>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
