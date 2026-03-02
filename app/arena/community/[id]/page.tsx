import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { AskAiButton } from '@/components/knowledge-hub/ask-ai-button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { RelatedProblems } from '@/components/knowledge-hub/related-problems';

// إجبار الصفحة تجيب أحدث داتا دايماً
export const dynamic = 'force-dynamic';

async function getQuestionById(id: string) {
    try {
        const supabase = await createSupabaseServerClient(cookies());
        const { data, error } = await supabase
            .from('ExternalKnowledgeHub')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error("❌ DB Error fetching question details", error);
            return null; // شيلنا الـ Mock Data عشان نعتمد على الحقيقي بس
        }
        return data;
    } catch (e) {
        console.error("❌ Server Error fetching question details", e);
        return null;
    }
}

export default async function QuestionDetailsPage({ params }: { params: { id: string } }) {
    // Await params for Next.js 15+ compatibility
    const p = await params;
    const question = await getQuestionById(p.id);

    if (!question) {
        notFound();
    }

    // 💡 التريكة الهندسية: فصل المشكلة الأساسية عن كود التعليقات المخفي (JSON)
    const rawContent = question.content_en || "";
    const [mainContent, commentsJson] = rawContent.split("|||COMMENTS_START|||");

    let commentsList: any[] = [];
    if (commentsJson) {
        try {
            commentsList = JSON.parse(commentsJson);
        } catch (e) {
            console.error("Error parsing comments", e);
        }
    }

    // إعدادات تلوين الأكواد (عشان نستخدمها في المشكلة وفي التعليقات كمان)
    const markdownComponents = {
        code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            return !inline && match ? (
                <SyntaxHighlighter
                    style={vscDarkPlus as any}
                    language={match[1]}
                    PreTag="div"
                    className="rounded-xl border border-border/50 my-4 overflow-hidden"
                    {...props}
                >
                    {String(children).replace(/\n$/, '')}
                </SyntaxHighlighter>
            ) : (
                <code className={`${className} bg-muted px-1.5 py-0.5 rounded-md font-mono text-sm`} {...props}>
                    {children}
                </code>
            );
        }
    };

    return (
        <div className="container mx-auto py-8 px-4 max-w-4xl relative">
            {/* --- الهيدر (العنوان والملخص) --- */}
            <div className="mb-8 border-b pb-6 border-border/50">
                <div className="flex items-center gap-4 mb-4">
                    <Badge variant="outline" className="uppercase bg-primary/5">{question.platform.replace('_', ' ')}</Badge>
                    <span className="text-sm text-muted-foreground font-medium">
                         {new Date(question.published_at!).toLocaleDateString('ar-EG')}
                     </span>
                </div>

                <h1 className="text-3xl font-bold tracking-tight mb-4 leading-snug">
                    {question.title_ar || question.title_en}
                </h1>

                {question.title_en && question.title_ar && (
                    <h2 className="text-xl text-muted-foreground mb-6" dir="ltr">
                        {question.title_en}
                    </h2>
                )}

                <div className="bg-primary/5 p-5 rounded-2xl border border-primary/20 mb-6 shadow-sm">
                    <h3 className="font-bold flex items-center gap-2 mb-3 text-primary">
                        ✨ ملخص الذكاء الاصطناعي (AI Summary)
                    </h3>
                    <p className="text-foreground/90 leading-relaxed text-lg">{question.summary_ar}</p>
                </div>

                <div className="flex gap-2 flex-wrap">
                    {question.tags?.map((tag: string) => (
                        <Badge key={tag} variant="secondary" className="px-3 py-1">{tag}</Badge>
                    ))}
                </div>
            </div>

            {/* --- الجزء الأول: وصف المشكلة الأصلية --- */}
            <div className="bg-card p-6 md:p-8 rounded-3xl border shadow-sm mb-12">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2 border-b pb-4">
                    📝 تفاصيل المشكلة
                </h3>
                <div className="prose prose-neutral dark:prose-invert max-w-none">
                    <ReactMarkdown components={markdownComponents}>
                        {mainContent}
                    </ReactMarkdown>
                </div>
            </div>

            {/* --- الجزء الثاني: التعليقات (ستايل السوشيال ميديا) --- */}
            {commentsList.length > 0 && (
                <div className="mb-12">
                    <h3 className="text-2xl font-bold mb-8 flex items-center gap-3">
                        💬 الحلول والتعليقات
                        <span className="bg-primary text-primary-foreground text-sm py-1 px-3 rounded-full">
                            {commentsList.length}
                        </span>
                    </h3>

                    <div className="flex flex-col gap-6">
                        {commentsList.map((comment: any, index: number) => (
                            <div key={index} className="flex gap-4 p-5 sm:p-6 bg-card rounded-3xl border shadow-sm hover:shadow-md transition-all duration-300">
                                {/* صورة صاحب التعليق */}
                                <img
                                    src={comment.avatar}
                                    alt={comment.author}
                                    className="w-12 h-12 rounded-full border-2 border-primary/20 object-cover flex-shrink-0 shadow-sm bg-muted"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src = 'https://github.com/identicons/user.png';
                                    }}
                                />

                                {/* محتوى التعليق */}
                                <div className="flex-1 overflow-hidden">
                                    <div className="flex items-center gap-3 mb-4">
                                        <h4 className="font-bold text-[16px]">{comment.author}</h4>
                                        {/* بادج "أفضل حل" لأول تعليق دايماً */}
                                        {index === 0 && (
                                            <span className="text-xs px-2.5 py-1 bg-green-500/10 text-green-600 dark:text-green-400 rounded-full border border-green-500/20 font-medium">
                                                🎯 أفضل إجابة
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-sm text-foreground/90 prose prose-neutral dark:prose-invert max-w-none">
                                        {/* استخدمنا نفس إعدادات الماركداون هنا عشان الأكواد تتلون جوه التعليقات */}
                                        <ReactMarkdown components={markdownComponents}>
                                            {comment.body}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* --- الجزء الثالث: مشاكل من أرض الواقع (Related Problems) --- */}
            <div className="mb-24">
                {/* بنبعت التاجز بتاعة السؤال الحالي، ولو مفيش تاجز بنبعت كلمة عامة زي 'javascript' */}
                <RelatedProblems keywords={question.tags && question.tags.length > 0 ? question.tags : ['javascript']} />
            </div>

            {/* زرار شات الذكاء الاصطناعي الخاص بالسؤال */}
            <div className="fixed bottom-6 right-6 z-50">
                {/* بعتنا الـ mainContent بس عشان الـ AI ميتوهش في التعليقات */}
                <AskAiButton questionContext={`Title: ${question.title_en}\n\nContent: ${mainContent}`} />
            </div>
        </div>
    );
}