import { FeedCard, KnowledgeHubItem } from '@/components/knowledge-hub/feed-card';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export const revalidate = 60; // Revalidate the page every 60 seconds

async function fetchQuestions() {
    // In a real scenario we'd query Supabase here
    // const supabase = await createSupabaseServerClient(cookies());
    // const { data, error } = await supabase.from('ExternalKnowledgeHub').select('*').order('created_at', { ascending: false });
    // if (error) throw error;
    // return data;

    // For sandbox purposes without a working DB, let's mock it if it errors out
    try {
        const supabase = await createSupabaseServerClient(cookies());
        const { data, error } = await supabase.from('ExternalKnowledgeHub').select('*').order('created_at', { ascending: false });
        if (error) {
             console.log("DB Error fetching questions, returning mock data", error);
             return getMockData();
        }
        return data as KnowledgeHubItem[];
    } catch (e) {
        console.log("Error fetching questions, returning mock data", e);
        return getMockData();
    }
}

function getMockData(): KnowledgeHubItem[] {
    return [
        {
            id: 'mock-id-1',
            external_id: 'so_123',
            platform: 'stackoverflow',
            title_en: 'How to fetch data in Next.js 14 Server Components?',
            content_en: 'Can someone explain the recommended way to fetch data in Next.js 14 Server Components without using SWR or React Query?',
            title_ar: 'كيفية جلب البيانات في Next.js 14 Server Components؟',
            summary_ar: 'لجلب البيانات في Next.js 14، يمكنك استخدام دالة fetch الأصلية مباشرة داخل مكونات الخادم غير المتزامنة (async Server Components). لا تحتاج إلى مكتبات خارجية مثل SWR.',
            tags: ['next.js', 'react', 'javascript'],
            source_url: 'https://stackoverflow.com',
            author_name: 'DevMaster',
            published_at: '2024-03-20T10:00:00Z'
        },
        {
            id: 'mock-id-2',
            external_id: 'devto_456',
            platform: 'devto',
            title_en: 'Mastering Tailwind CSS Grid',
            content_en: 'A deep dive into using CSS Grid with Tailwind utilities...',
            title_ar: 'احتراف Tailwind CSS Grid',
            summary_ar: 'هذا المقال يغطي أساسيات استخدام نظام الشبكة (Grid) في Tailwind CSS لإنشاء تصميمات متجاوبة بسهولة وبدون كتابة CSS مخصص.',
            tags: ['css', 'tailwind', 'frontend'],
            source_url: 'https://dev.to',
            author_name: 'CSSNinja',
            published_at: '2024-03-19T14:30:00Z'
        }
    ]
}

export default async function KnowledgeHubPage() {
    const questions = await fetchQuestions();

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <div className="mb-8">
                <h1 className="text-4xl font-bold tracking-tight mb-2">Knowledge Hub</h1>
                <p className="text-xl text-muted-foreground">
                    Discover trending questions and articles from the community, enhanced with AI explanations.
                </p>
            </div>

            {/* Basic filter placeholder */}
            <div className="flex gap-4 mb-8">
                <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium text-sm">All</button>
                <button className="px-4 py-2 bg-muted text-muted-foreground hover:bg-muted/80 rounded-md font-medium text-sm transition-colors">Stack Overflow</button>
                <button className="px-4 py-2 bg-muted text-muted-foreground hover:bg-muted/80 rounded-md font-medium text-sm transition-colors">Dev.to</button>
            </div>

            <div className="grid gap-6">
                {questions.map((item) => (
                    <FeedCard key={item.id} item={item} />
                ))}
            </div>
            {questions.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                    No questions found. The sync job might not have run yet.
                </div>
            )}
        </div>
    );
}
