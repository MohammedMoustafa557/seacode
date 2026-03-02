// app/admin/notifications/page.tsx
import { createServerClient } from '@supabase/ssr'; // المكتبة الحديثة
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import NotificationForm from '@/components/admin/NotificationForm';

export default async function AdminPage() {
    const cookieStore = await cookies(); // في Next.js 15+ لازم await للـ cookies

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        cookieStore.set(name, value, options)
                    );
                },
            },
        }
    );

    // 1. التأكد من تسجيل الدخول
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect('/login');
    }

    // 2. التأكد من أنه أدمن
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (profile?.role !== 'admin') {
        return (
            <div className="flex items-center justify-center min-h-screen text-white bg-[#020617]">
                <div className="text-center p-8 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <h1 className="text-2xl font-bold mb-2">وصول مرفوض ❌</h1>
                    <p className="text-slate-400">عفواً، لا تملك صلاحية الوصول لهذه الصفحة.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#020617] py-12 px-4">
            <NotificationForm />
        </div>
    );
}