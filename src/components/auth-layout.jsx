import Link from 'next/link'
import { ArrowLeft, Cloud, FolderOpen, Lock, ShieldCheck } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'

export function AuthLayout({ eyebrow, title, description, children }) {
    return (
        <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col">
            {/* Subtle top bar */}
            <header className="h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/80 px-4 sm:px-8 flex items-center justify-between">
                <Link href="/" className="focus:outline-none">
                    <BrandMark size="sm" />
                </Link>
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to home
                </Link>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
                <div className="mx-auto grid w-full max-w-[1040px] min-h-[620px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2">
                    {/* Left Brand Panel */}
                    <aside className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#2F4B86] p-7 text-white sm:p-10 md:min-h-0">
                        <div className="relative z-10">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-medium text-blue-100 transition hover:bg-white/15 hover:text-white"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Back to home
                            </Link>
                        </div>

                        <div className="relative z-10 my-auto py-8 max-w-sm">
                            <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                                <Cloud className="h-5 w-5 text-white" />
                            </div>
                            <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-blue-100/75 uppercase">
                                A clearer kind of cloud
                            </p>
                            <h2 className="text-3xl font-semibold leading-[1.12] tracking-tight sm:text-[38px]">
                                Your files.
                                <br />
                                Your own space.
                            </h2>
                            <p className="mt-4 text-sm leading-6 text-blue-100/80">
                                Keep the important things close and everything else right where you left it.
                            </p>
                            <div className="mt-6 flex items-start gap-2.5 text-xs text-blue-50/90">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-200" />
                                <span>
                                    <span className="block font-semibold text-white">Thoughtfully private</span>
                                    You choose what stays yours and what gets shared.
                                </span>
                            </div>
                        </div>

                        {/* Layered Folder Cards Decoration */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-10 right-3 h-40 w-60 opacity-65 sm:right-8"
                        >
                            <div className="absolute bottom-0 right-14 flex h-28 w-40 rotate-[-18deg] items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] shadow-xl">
                                <FolderOpen className="h-12 w-12 text-white/35" strokeWidth={1.1} />
                            </div>
                            <div className="absolute bottom-3 right-6 flex h-28 w-40 rotate-[-8deg] items-center justify-center rounded-xl border border-white/20 bg-white/[0.11]">
                                <FolderOpen className="h-12 w-12 text-white/45" strokeWidth={1.1} />
                            </div>
                            <div className="absolute bottom-0 right-0 flex h-28 w-40 rotate-[6deg] items-center justify-center rounded-xl border border-white/25 bg-white/[0.14]">
                                <FolderOpen className="h-12 w-12 text-white/55" strokeWidth={1.1} />
                            </div>
                        </div>
                    </aside>

                    {/* Right Form Panel */}
                    <section
                        className="flex flex-col justify-center px-6 py-9 sm:px-10 md:px-12"
                        aria-labelledby="auth-heading"
                    >
                        <div className="mx-auto w-full max-w-[360px]">
                            <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-slate-400">
                                {eyebrow}
                            </p>
                            <h1
                                id="auth-heading"
                                className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
                            >
                                {title}
                            </h1>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {description}
                            </p>

                            <div className="mt-7">{children}</div>

                            <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-5 text-center">
                                <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-300 dark:text-slate-600">
                                    Your files stay yours
                                </p>
                                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                                    <Lock className="h-3 w-3 text-emerald-500" />
                                    Private by design. No silent eyes.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    )
}
