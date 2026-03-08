import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const next = searchParams.get('next') ?? '/dashboard'

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error) {
            // 💡 الحل السحري: إعطاء دور "طالب" افتراضي لأي شخص يسجل بالـ OAuth
            const { data: { user } } = await supabase.auth.getUser()

            if (user && !user.user_metadata?.role) {
                await supabase.auth.updateUser({
                    data: { role: 'student' }
                })
            }

            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    return NextResponse.redirect(`${origin}/login?error=Authentication_Failed`)
}