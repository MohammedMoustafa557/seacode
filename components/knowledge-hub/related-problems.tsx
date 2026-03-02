import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { FeedCard } from '@/components/knowledge-hub/feed-card';

export async function RelatedProblems({ keywords }: { keywords: string[] }) {
    const supabase = await createSupabaseServerClient(cookies());

    // 💡 التريكة هنا: بنبحث في الداتا بيز عن الأسئلة اللي التايتل أو التاجز بتاعتها فيها كلمات الدرس
    // هنستخدم كلمة واحدة للتبسيط في البحث (مثلاً: 'useEffect')
    const mainKeyword = keywords[0].toLowerCase();

    const { data, error } = await supabase
        .from('ExternalKnowledgeHub')
        .select('*')
        .ilike('title_en', `%${mainKeyword}%`) // بيبحث عن الكلمة جوه العنوان
        .limit(3) // هنجيب أهم 3 مشاكل بس عشان منزحمش صفحة الدرس
        .order('published_at', { ascending: false });

    if (error || !data || data.length === 0) {
        return null; // لو مفيش مشاكل مسحوبة في الموضوع ده، مش هنعرض السيكشن أصلاً
    }

    return (
        <div className="mt-12 bg-primary/5 p-6 md:p-8 rounded-3xl border border-primary/10">
            <h3 className="text-2xl font-bold mb-3 flex items-center gap-2">
                🔥 من أرض الواقع (Real-World Bugs)
            </h3>
            <p className="text-muted-foreground mb-6 text-lg">
                تطبيقاً على درس اليوم، إليك أحدث المشاكل التي واجهت المطورين في <span className="font-bold text-foreground">({mainKeyword})</span> وكيف تم حلها:
            </p>

            <div className="grid gap-4">
                {data.map((item) => (
                    // بنستخدم نفس الكارت الشيك اللي عملناه في صفحة الـ Community!
                    <FeedCard key={item.id} item={item} />
                ))}
            </div>
        </div>
    );
}