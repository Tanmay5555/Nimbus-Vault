'use client'

import { useState } from 'react'
import { ArrowRight, Check, Cloud, CloudUpload, HardDrive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { formatFileSize, STORAGE_QUOTA_BYTES } from '@/utils/format'

export function PlanBillingView({
    storageSummary,
    onManageFiles,
    onUploadClick,
    onSelectPaidPlan,
}) {
    const [billingCycle, setBillingCycle] = useState('yearly')
    const { totalSize, usagePercentage } = storageSummary

    const plans = [
        {
            name: 'Free',
            tagline: 'A little room for everyday life',
            monthlyPrice: '$0',
            yearlyPrice: '$0',
            storage: '10 GB secure storage',
            current: true,
            features: [
                'Private user-scoped storage bucket',
                'Password & expiring share links',
                'In-browser previews & Trash restore',
            ],
        },
        {
            name: 'Plus',
            tagline: 'Space to keep a little more',
            monthlyPrice: '$4.00',
            yearlyPrice: '$3.20',
            storage: '2 TB secure storage',
            popular: true,
            features: [
                'Everything in Free, expanded',
                'Larger single-file upload limits',
                'Priority file previews & search',
            ],
        },
        {
            name: 'Family',
            tagline: 'Room for everyone you love',
            monthlyPrice: '$9.00',
            yearlyPrice: '$7.20',
            storage: '3 TB secure storage',
            features: [
                'Shared spaces for up to 5 members',
                'Individual private vaults included',
                'Unified storage management',
            ],
        },
    ]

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
                        Room for what matters — choose a plan that gives your files the space they need.
                    </p>
                </div>

                <Button
                    variant="outline"
                    onClick={onUploadClick}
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
                        <div className="flex items-center gap-2 mt-1">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                NimbusVault Free
                            </h2>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold uppercase tracking-wide">
                                Active
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {formatFileSize(STORAGE_QUOTA_BYTES)} storage · {formatFileSize(totalSize)} used
                        </p>
                    </div>
                </div>

                <div className="w-full md:w-72 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Storage used</span>
                        <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                            {formatFileSize(totalSize)} / {formatFileSize(STORAGE_QUOTA_BYTES)}
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                            className="h-full bg-[#2563EB] rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(usagePercentage, totalSize > 0 ? 2 : 0)}%` }}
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
                    {plans.map((plan) => (
                        <div
                            key={plan.name}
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
                            {plan.current && (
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
                                disabled={plan.current}
                                onClick={() => onSelectPaidPlan(plan.name)}
                                variant={plan.popular ? 'default' : 'outline'}
                                className={cn(
                                    'mt-6 w-full rounded-lg h-9 text-xs font-medium',
                                    plan.popular
                                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                                        : 'border-slate-200 dark:border-slate-700'
                                )}
                            >
                                {plan.current ? 'Current plan' : `Upgrade to ${plan.name}`}
                            </Button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
