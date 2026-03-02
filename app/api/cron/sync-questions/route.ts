import { NextRequest, NextResponse } from 'next/server'; // 👈 ضفنا NextRequest هنا
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey || 'dummy_key');

async function processWithAI(content: string, title: string) {
    try {
        if (!apiKey || apiKey === 'dummy_key') return { title_ar: title, summary_ar: "Mocked" };
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const prompt = `
            Act as a Senior Engineer at SeaCode. Translate this title and summarize the content.
            Keep technical terms in English.
            Return ONLY JSON: {"title_ar": "...", "summary_ar": "..."}
            Title: ${title}
            Content: ${content.substring(0, 1500)}
        `;
        const result = await model.generateContent(prompt);
        let text = result.response.text();
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : { title_ar: title, summary_ar: "تعذر التلخيص" };
    } catch (e) {
        return { title_ar: title, summary_ar: "خطأ بالذكاء الاصطناعي" };
    }
}

// 👈 خلينا الدالة تستقبل request عشان نقرأ منه كلمة السر
export async function GET(request: NextRequest) {
    try {
        // 🛡️ بداية كود الحماية (Security Check) 🛡️
        const authHeader = request.headers.get('authorization');

        // لو إحنا على سيرفر حقيقي (Production) وكلمة السر مش مطابقة، ارفض الطلب
        if (process.env.NODE_ENV === 'production' && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
            console.warn("⚠️ تم صد محاولة غير مصرح بها لتشغيل الـ Cron Job!");
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        // 🛡️ نهاية كود الحماية 🛡️

        console.log("🚀 Starting SeaCode Ultimate Sync (SO, GitHub, Reddit)...");
        const headers = { 'User-Agent': 'SeaCode-Academy-App' };

        // 1. Stack Overflow (5 أسئلة)
        const soQuestionsUrl = 'https://api.stackexchange.com/2.3/questions?order=desc&sort=hot&tagged=react&site=stackoverflow&filter=!6WPI71-zZ(96v&pagesize=5';
        const soRes = await fetch(soQuestionsUrl);
        const soQuestions = soRes.ok ? (await soRes.json()).items : [];
        const soIds = soQuestions.map((q: any) => q.question_id).join(';');
        let soAnswers: any[] = [];
        if (soIds) {
            const ansRes = await fetch(`https://api.stackexchange.com/2.3/questions/${soIds}/answers?order=desc&sort=votes&site=stackoverflow&filter=!nNPvSNdWme`);
            if (ansRes.ok) soAnswers = (await ansRes.json()).items || [];
        }

        const soDataFull = soQuestions.map((q: any) => {
            const qAnswers = soAnswers.filter(a => a.question_id === q.question_id);
            // تحسين شكل عرض الإجابات بـ Markdown Blockquotes
            const answersText = qAnswers.slice(0, 2).map(a =>
                `\n\n---\n> 👤 **الحل بواسطة ( ${a.owner.display_name} )**:\n> \n> ${a.body_markdown?.replace(/\n/g, '\n> ') || a.body}`
            ).join('');

            return {
                external_id: `so_${q.question_id}`,
                platform: 'stackoverflow',
                title_en: q.title,
                content_en: `## وصف المشكلة:\n${q.body_markdown || q.title}\n\n${answersText || '\n\n*لا توجد إجابات بعد.*'}`,
                tags: q.tags || ['react'],
                source_url: q.link,
                author_name: q.owner?.display_name,
                published_at: new Date(q.creation_date * 1000).toISOString(),
                image_url: q.owner?.profile_image
            };
        });

        // 2. GitHub Issues (5 مشاكل)
        const ghIssuesUrl = 'https://api.github.com/search/issues?q=label:bug+language:javascript+comments:>0+state:closed&sort=updated&order=desc&per_page=5';
        const ghRes = await fetch(ghIssuesUrl, { headers });
        const ghIssues = ghRes.ok ? (await ghRes.json()).items : [];

        const ghDataFull = await Promise.all(ghIssues.map(async (issue: any) => {
            const commentsRes = await fetch(issue.comments_url, { headers });
            const comments = commentsRes.ok ? await commentsRes.json() : [];
            // تحسين شكل عرض التعليقات
            const commentsText = comments.slice(0, 2).map((c: any) =>
                `\n\n---\n> 💬 **تعليق من ( ${c.user.login} )**:\n> \n> ${c.body.replace(/\n/g, '\n> ')}`
            ).join('');

            return {
                external_id: `gh_issue_${issue.id}`,
                platform: 'github_discussions',
                title_en: issue.title,
                content_en: `## وصف المشكلة:\n${issue.body || 'بدون وصف'}\n\n${commentsText}`,
                tags: ['github', 'bug', 'javascript'],
                source_url: issue.html_url,
                author_name: issue.user?.login,
                published_at: new Date(issue.closed_at).toISOString(),
                image_url: issue.user?.avatar_url
            };
        }));

        // 3. Reddit (أقوى مصدر للسوشيال ميديا البرمجية - 5 بوستات)
        const redditUrl = 'https://www.reddit.com/r/reactjs/hot.json?limit=5';
        const redditRes = await fetch(redditUrl, { headers });
        const redditPosts = redditRes.ok ? (await redditRes.json()).data.children : [];

        const redditDataFull = redditPosts.map(({ data: post }: any) => {
            return {
                external_id: `reddit_${post.id}`,
                platform: 'reddit_tech',
                title_en: post.title,
                content_en: `## النقاش:\n${post.selftext || '*نقاش بدون وصف، اضغط على الرابط الأصلي للمزيد*'}\n\n---\n> 🔗 **للاطلاع على التعليقات في Reddit:**\n> [اضغط هنا للذهاب للبوست](${post.url})`,
                tags: ['reddit', 'react', 'discussion'],
                source_url: `https://reddit.com${post.permalink}`,
                author_name: post.author,
                published_at: new Date(post.created_utc * 1000).toISOString(),
                image_url: null
            };
        });

        // دمج البيانات (15 سؤال في الضربة الواحدة)
        const combinedData = [...soDataFull, ...ghDataFull, ...redditDataFull];

        const enrichedData = [];
        for (const item of combinedData) {
            const aiResults = await processWithAI(item.content_en, item.title_en);
            enrichedData.push({
                ...item,
                title_ar: aiResults.title_ar,
                summary_ar: aiResults.summary_ar
            });
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const { error: dbError } = await supabase.from('ExternalKnowledgeHub').upsert(enrichedData, { onConflict: 'external_id' });
        if (dbError) throw dbError;

        return NextResponse.json({ success: true, count: enrichedData.length });

    } catch (e: any) {
        return NextResponse.json({ success: false, error: e.message }, { status: 500 });
    }
}