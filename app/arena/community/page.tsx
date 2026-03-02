import { FeedCard, KnowledgeHubItem } from '@/components/knowledge-hub/feed-card';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import Link from 'next/link'; // 👈 ضفنا اللينك عشان الفلترة

export const dynamic = 'force-dynamic';

async function fetchQuestions() {
    try {
        const supabase = await createSupabaseServerClient(cookies());

        const { data, error } = await supabase
            .from('ExternalKnowledgeHub')
            .select('*')
            .order('published_at', { ascending: false });

        if (error) {
            console.error("❌ DB Error fetching questions:", error);
            return [];
        }

        return data as KnowledgeHubItem[];
    } catch (e) {
        console.error("❌ Server Error fetching questions:", e);
        return [];
    }
}

// 💡 ضفنا searchParams عشان نقرأ الفلتر من الرابط (مثال: ?filter=stackoverflow)
export default async function KnowledgeHubPage({
                                                   searchParams
                                               }: {
    searchParams: Promise<{ filter?: string }>
}) {
    // فك الـ Promise عشان يتوافق مع Next.js 15
    const resolvedParams = await searchParams;
    const currentFilter = resolvedParams.filter || 'all';

    // 1. جلب كل البيانات
    const allQuestions = await fetchQuestions();

    // 2. تطبيق الفلتر برمجياً
    const filteredQuestions = currentFilter === 'all'
        ? allQuestions
        : allQuestions.filter(q => q.platform === currentFilter);

    // 3. دالة ذكية لتغيير لون الزرار النشط (عشان المستخدم يعرف هو واقف فين)
    const getButtonClass = (filterName: string) =>
        currentFilter === filterName
            ? "px-5 py-2 bg-primary text-primary-foreground rounded-full font-bold text-sm shadow-md transition-all scale-105"
            : "px-5 py-2 bg-muted text-muted-foreground hover:bg-primary/20 rounded-full font-medium text-sm transition-all";

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <div className="mb-10">
                <h1 className="text-4xl font-bold tracking-tight mb-3">SeaCode Knowledge Hub</h1>
                <p className="text-xl text-muted-foreground">
                    استكشف أحدث الأسئلة والمقالات البرمجية من مجتمعات المطورين، مبسطة ومشروحة بالذكاء الاصطناعي.
                </p>
            </div>

            {/* --- أزرار الفلترة (دلوقتي شغالة وحية 100%) --- */}
            {/* استخدمنا scroll={false} عشان الصفحة ماتنطش لفوق لما تدوس */}
            <div className="flex flex-wrap gap-3 mb-10 pb-4 border-b border-border/50">
                <Link href="/arena/community" scroll={false} className={getButtonClass('all')}>
                    الكل (All)
                </Link>
                <Link href="/arena/community?filter=stackoverflow" scroll={false} className={getButtonClass('stackoverflow')}>
                    Stack Overflow
                </Link>
                <Link href="/arena/community?filter=github_discussions" scroll={false} className={getButtonClass('github_discussions')}>
                    GitHub
                </Link>
                <Link href="/arena/community?filter=reddit_tech" scroll={false} className={getButtonClass('reddit_tech')}>
                    Reddit
                </Link>
                <Link href="/arena/community?filter=devto" scroll={false} className={getButtonClass('devto')}>
                    Dev.to
                </Link>
            </div>

            {/* --- عرض الكروت بعد الفلترة --- */}
            <div className="grid gap-6">
                {filteredQuestions.length > 0 ? (
                    filteredQuestions.map((item) => (
                        <FeedCard key={item.id} item={item} />
                    ))
                ) : (
                    <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-3xl bg-muted/10">
                        <p className="text-xl font-semibold mb-2">لا توجد أسئلة حالياً في هذا القسم.</p>
                        <p className="text-sm">تأكد من تشغيل الـ Sync Job أو اختر قسماً آخر من الفلاتر بالأعلى.</p>
                    </div>
                )}
            </div>
        </div>
    );
}