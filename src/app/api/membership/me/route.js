import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { fetchEffectiveMembership } from '@/utils/membership'

export async function GET() {
    try {
        const supabase = await createClient()
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const membership = await fetchEffectiveMembership(supabase, user.id)
        return NextResponse.json(membership)
    } catch (err) {
        console.error('Membership Fetch Error:', err)
        return NextResponse.json({ error: 'Failed to load membership status' }, { status: 500 })
    }
}
