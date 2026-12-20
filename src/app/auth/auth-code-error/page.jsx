import Link from 'next/link'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { BrandMark } from '@/components/brand-mark'

export default function AuthCodeErrorPage() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0F17] p-4">
            <Link href="/" className="mb-7 focus:outline-none">
                <BrandMark size="lg" />
            </Link>
            <Card className="w-full max-w-md border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
                <CardHeader className="text-center pt-7">
                    <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/60 rounded-xl flex items-center justify-center mx-auto mb-3.5 text-rose-600 dark:text-rose-400">
                        <AlertCircle className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        Authentication failed
                    </CardTitle>
                    <CardDescription className="text-slate-500 dark:text-slate-400 text-xs">
                        The verification link is invalid or has expired. Please try signing in again.
                    </CardDescription>
                </CardHeader>
                <CardFooter className="flex flex-col gap-2 pb-7">
                    <Button asChild className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg h-10 text-sm">
                        <Link href="/login">Return to sign in</Link>
                    </Button>
                    <Button asChild variant="ghost" className="w-full gap-1.5 rounded-lg text-xs h-9">
                        <Link href="/">
                            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
