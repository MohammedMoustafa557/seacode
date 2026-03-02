import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { AskAiButton } from '@/components/knowledge-hub/ask-ai-button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

async function getQuestionById(id: string) {
    try {
        const supabase = await createSupabaseServerClient(cookies());
        const { data, error } = await supabase.from('ExternalKnowledgeHub').select('*').eq('id', id).single();
        if (error) {
            console.error("DB Error fetching question details", error);
            // Fallback for mocked environment if not found
            return getMockQuestion(id);
        }
        return data;
    } catch (e) {
        console.error("Error fetching question details", e);
        return getMockQuestion(id);
    }
}

function getMockQuestion(id: string) {
     if (id === 'mock-id-1') {
        return {
             id: 'mock-id-1',
             external_id: 'so_123',
             platform: 'stackoverflow',
             title_en: 'How to fetch data in Next.js 14 Server Components?',
             content_en: 'Can someone explain the recommended way to fetch data in Next.js 14 Server Components without using SWR or React Query?\n\n```javascript\nexport default async function Page() {\n  const res = await fetch("https://api.example.com/data");\n  const data = await res.json();\n  return <main>{JSON.stringify(data)}</main>;\n}\n```\n\nIs this still the recommended approach?',
             title_ar: 'كيفية جلب البيانات في Next.js 14 Server Components؟',
             summary_ar: 'لجلب البيانات في Next.js 14، يمكنك استخدام دالة fetch الأصلية مباشرة داخل مكونات الخادم غير المتزامنة (async Server Components). لا تحتاج إلى مكتبات خارجية مثل SWR.',
             tags: ['next.js', 'react', 'javascript'],
             source_url: 'https://stackoverflow.com',
             author_name: 'DevMaster',
             published_at: '2024-03-20T10:00:00Z'
        };
     }
     return null;
}

export default async function QuestionDetailsPage({ params }: { params: { id: string } }) {
    // Await params here as they are required to be awaited in newer Next versions if accessed asynchronously.
    // Assuming params is available sync or async based on Next.js version (14 usually has params as a prop, but 15+ needs await).
    // The instructions say Next 16.1.0 so we need to `await params`.
    const p = await params;

    const question = await getQuestionById(p.id);

    if (!question) {
        notFound();
    }

    return (
        <div className="container mx-auto py-8 px-4 max-w-4xl relative">
            <div className="mb-8 border-b pb-6">
                 <div className="flex items-center gap-4 mb-4">
                     <Badge variant="outline" className="uppercase">{question.platform}</Badge>
                     <span className="text-sm text-muted-foreground">
                         {new Date(question.published_at!).toLocaleDateString()}
                     </span>
                 </div>

                 <h1 className="text-3xl font-bold tracking-tight mb-4 leading-snug">
                     {question.title_ar || question.title_en}
                 </h1>

                 {question.title_en && question.title_ar && (
                     <h2 className="text-xl text-muted-foreground italic mb-6">
                         {question.title_en}
                     </h2>
                 )}

                 <div className="bg-primary/5 p-4 rounded-lg border border-primary/20 mb-6">
                     <h3 className="font-semibold mb-2 flex items-center gap-2">
                         ✨ AI Summary (ملخص الذكاء الاصطناعي)
                     </h3>
                     <p className="text-sm leading-relaxed">{question.summary_ar}</p>
                 </div>

                 <div className="flex gap-2 flex-wrap">
                     {question.tags?.map(tag => (
                         <Badge key={tag} variant="secondary">{tag}</Badge>
                     ))}
                 </div>
            </div>

            <div className="prose prose-neutral dark:prose-invert max-w-none mb-20">
                 <ReactMarkdown
                     components={{
                         code({ node, inline, className, children, ...props }: any) {
                             const match = /language-(\w+)/.exec(className || '');
                             return !inline && match ? (
                                 <SyntaxHighlighter
                                     style={vscDarkPlus as any}
                                     language={match[1]}
                                     PreTag="div"
                                     {...props}
                                 >
                                     {String(children).replace(/\n$/, '')}
                                 </SyntaxHighlighter>
                             ) : (
                                 <code className={className} {...props}>
                                     {children}
                                 </code>
                             );
                         }
                     }}
                 >
                     {question.content_en}
                 </ReactMarkdown>
            </div>

            <AskAiButton questionContext={`Title: ${question.title_en}\n\nContent: ${question.content_en}`} />
        </div>
    );
}
