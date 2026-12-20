'use client'

import React, { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import {
  ArrowRight,
  Check,
  FolderOpen,
  HardDrive,
  Lock,
  Moon,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark, FolderIllustration } from '@/components/brand-mark'

const emptySubscribe = () => () => {}

export function HomeLanding({ onLaunchDashboard, user, onOpenPlans }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const [billingCycle, setBillingCycle] = useState('yearly')

  const pillars = [
    {
      icon: FolderOpen,
      title: 'Everything in its place',
      description:
        'Keep work, memories, and the little things neatly organized in one calm space.',
    },
    {
      icon: Share2,
      title: 'Sharing, without the mess',
      description:
        'Send a link, choose who can open it, and stay in control of every file.',
    },
    {
      icon: ShieldCheck,
      title: 'Private by design',
      description:
        'Your files are yours. Simple access controls keep your space personal.',
    },
  ]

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
        'In-browser previews & AI assistant',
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
        'Priority file previews & search',
        'Extended share link analytics',
      ],
    },
    {
      name: 'Family',
      tagline: 'Room for everyone you love',
      monthlyPrice: '$9.00',
      yearlyPrice: '$7.20',
      storage: '3 TB secure storage',
      features: [
        'Shared family folders & spaces',
        'Individual private vaults included',
        'Simple unified storage controls',
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="focus:outline-none">
            <BrandMark />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-500 dark:text-slate-400">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Features
            </a>
            <a href="#room-to-grow" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Storage
            </a>
            <a href="#plans" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Plans
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {!mounted ? (
                <span className="block w-4 h-4" />
              ) : resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user ? (
              <Button
                onClick={onLaunchDashboard}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium rounded-lg h-9 px-4 gap-1.5 shadow-xs"
              >
                Open dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  className="text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 h-9 px-3 rounded-lg"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button
                  asChild
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium rounded-lg h-9 px-4 shadow-xs"
                >
                  <Link href="/signup">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#2563EB] dark:text-blue-400 mb-3">
            A clearer kind of cloud
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-[52px] font-semibold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
            A calmer space that leaves your mind{' '}
            <span className="text-[#2563EB] dark:text-blue-400">feeling lighter.</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
            Keep the important things close and everything else right where you left it — with protected share links, instant previews, and an integrated AI assistant.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              onClick={onLaunchDashboard}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-11 px-5 text-sm gap-2 shadow-xs"
            >
              {user ? 'Open your workspace' : 'Start free'}
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-lg h-11 px-5 text-sm font-medium border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <a href="#plans">Compare plans</a>
            </Button>
          </div>
        </div>

        {/* Calm Workspace Window Preview */}
        <div className="mt-14 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="h-11 px-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-[#FAFBFC] dark:bg-slate-900/80">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
              <span className="ml-2 font-medium text-slate-500 dark:text-slate-400">
                Dashboard / Overview
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#2563EB]" /> Private Workspace
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 bg-[#F7F8FA] dark:bg-slate-950/60">
            {/* Preview Sidebar */}
            <div className="hidden md:flex md:col-span-3 flex-col justify-between p-4 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800">
              <div className="space-y-4">
                <BrandMark size="sm" />
                <div className="space-y-1 text-xs">
                  <div className="px-2.5 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 font-medium">
                    Dashboard
                  </div>
                  <div className="px-2.5 py-2 rounded-lg text-slate-500 dark:text-slate-400">
                    My files
                  </div>
                  <div className="px-2.5 py-2 rounded-lg text-slate-500 dark:text-slate-400">
                    Starred
                  </div>
                  <div className="px-2.5 py-2 rounded-lg text-slate-500 dark:text-slate-400">
                    Recent
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                <div className="flex justify-between mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Storage</span>
                  <span>2.4 GB / 10 GB</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-1/4 bg-[#2563EB] rounded-full" />
                </div>
              </div>
            </div>

            {/* Preview Main Content */}
            <div className="md:col-span-9 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                    Your quiet workspace
                  </p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-white">
                    Everything you need, right where you left it.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200">
                    Upload files
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium">
                    + Create new
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 grid grid-cols-3 gap-3">
                  {[
                    { name: 'Images', meta: '189 files', accent: 'blue' },
                    { name: 'Documents', meta: '100 files', accent: 'slate' },
                    { name: 'Videos', meta: '11 files', accent: 'emerald' },
                  ].map((folder) => (
                    <div
                      key={folder.name}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col items-start"
                    >
                      <FolderIllustration className="w-14 h-11 mb-2.5" accent={folder.accent} />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {folder.name}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">{folder.meta}</span>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                      Storage overview
                    </p>
                    <p className="text-lg font-semibold text-slate-900 dark:text-white mt-1">
                      2.4 GB <span className="text-xs font-normal text-slate-400">of 10 GB used</span>
                    </p>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex my-3">
                    <div className="bg-[#2563EB] w-[45%]" />
                    <div className="bg-amber-500 w-[25%]" />
                    <div className="bg-emerald-500 w-[15%]" />
                  </div>
                  <div className="grid grid-cols-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> Images
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500" /> Documents
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Card Value Pillars */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-4">
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Room to Grow Card */}
      <section id="room-to-grow" className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400">
              Room to grow
            </p>
            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-slate-900 dark:text-white mt-2">
              Start free. Stay organized.
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-lg">
              Begin with 10 GB of private cloud storage and upgrade whenever you need a little more room.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div>
              <p className="text-xs font-medium text-slate-400">Free</p>
              <p className="text-2xl font-semibold text-slate-900 dark:text-white">10 GB</p>
              <p className="text-[11px] text-slate-400">for everyday essentials</p>
            </div>

            {onOpenPlans ? (
              <Button
                variant="outline"
                onClick={onOpenPlans}
                className="rounded-lg h-10 px-4 text-xs font-medium border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 gap-2"
              >
                Compare plans
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                className="rounded-lg h-10 px-4 text-xs font-medium border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 gap-2"
              >
                <a href="#plans">
                  Compare plans
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Simple, Honest Plans */}
      <section id="plans" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-400">
              Simple, honest plans
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white mt-1.5">
              Find your fit
            </h2>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 self-start sm:self-auto">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                billingCycle === 'yearly'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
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
              className={`relative rounded-2xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between transition-all ${
                plan.popular
                  ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20 shadow-sm'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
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
                onClick={onLaunchDashboard}
                variant={plan.popular ? 'default' : 'outline'}
                className={`mt-6 w-full rounded-lg h-9 text-xs font-medium ${
                  plan.popular
                    ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {user ? (plan.current ? 'Open workspace' : 'Explore in workspace') : 'Get started'}
              </Button>
            </div>
          ))}
        </div>

        {/* AI & Privacy subtle strip */}
        <div className="mt-6 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white">Built-in Nimbus AI Assistant</strong>{' '}
              — ask questions about your storage, sharing links, and file organization anytime.
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.dispatchEvent(new CustomEvent('nimbus:open-chat'))}
            className="text-xs font-medium text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 self-start sm:self-auto"
          >
            Try assistant →
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" />
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            <span>Your space for what matters.</span>
          </div>

          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Create account
            </Link>
            <a href="#plans" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Plans
            </a>
            <span>© 2026 NimbusVault</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
