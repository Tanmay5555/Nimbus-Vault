import Link from 'next/link'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'

export default function AuthCodeErrorPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
            <Card className="w-full max-w-md border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 rounded-3xl shadow-xl">
                <CardHeader className="text-center pt-8">
                    <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/60 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-600 dark:text-rose-400">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        Authentication Failed
                    </CardTitle>
                    <CardDescription className="text-slate-500 dark:text-slate-400">
                        The verification link is invalid or has expired. Please try signing in again.
                    </CardDescription>
                </CardHeader>
                <CardFooter className="flex flex-col gap-2 pb-8">
                    <Link href="/login" className="w-full">
                        <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl">
                            Return to Sign In
                        </Button>
                    </Link>
                    <Link href="/" className="w-full">
                        <Button variant="ghost" className="w-full gap-2 rounded-xl text-xs">
                            <ArrowLeft className="w-4 h-4" /> Back to Home
                        </Button>
                    </Link>
                </CardFooter>
            </Card>
        </div>
    )
}
