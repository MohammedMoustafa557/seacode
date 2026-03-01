import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key_for_build');

async function processWithAI(content: string, title: string) {
    try {
        if (process.env.GEMINI_API_KEY === 'dummy_key_for_build' || !process.env.GEMINI_API_KEY) {
             return {
                 title_ar: title + ' (مترجم)',
                 summary_ar: 'ملخص تجريبي للحل باللغة العربية. (AI Processing Mocked)'
             }
        }
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            systemInstruction: "Act as a Senior Software Engineer translating technical content for an Arabic audience. Your tone should be professional, educational, and accurate."
        });
        const prompt = `
            Please process the following technical question/solution:

            1. Translate the title into professional Arabic.
            2. Provide a concise 2-sentence "Solution Summary" in Arabic (TL;DR).

            CRITICAL RULES FOR TRANSLATION:
            - Keep programming terms (like React, Hook, Middleware, API, Database, Component, etc.) in English or transliterated.
            - DO NOT translate technical terms literally (e.g., do not translate 'Hook' to 'خُطّاف').
            - The tone must be professional and educational for Arabic developers.

            Format the output strictly as a JSON object with two keys:
            {
              "title_ar": "...",
              "summary_ar": "..."
            }

            Title: ${title}
            Content: ${content.substring(0, 1500)}
        `;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
             return JSON.parse(jsonMatch[0]);
        }
        return { title_ar: title, summary_ar: "Could not generate summary." };
    } catch (e) {
        console.error("AI Processing Error:", e);
        return { title_ar: title, summary_ar: "Error generating summary." };
    }
}

export async function GET() {
    try {
        console.log("Starting cron job: sync-questions");

        // 1. Fetch from Stack Overflow
        // We fetch questions with 'react' tag sorted by creation date
        const soResponse = await fetch('https://api.stackexchange.com/2.3/questions?order=desc&sort=creation&tagged=react&site=stackoverflow&filter=!nNPvSNdWme');
        let soQuestions = [];
        if (soResponse.ok) {
            const data = await soResponse.json();
            soQuestions = data.items || [];
        } else {
             console.error("Stack overflow API error", await soResponse.text());
        }

        // 2. Fetch from Dev.to
        const devtoResponse = await fetch('https://dev.to/api/articles?tag=react&top=1&per_page=10');
        let devtoArticles = [];
        if (devtoResponse.ok) {
            devtoArticles = await devtoResponse.json();
        } else {
             console.error("Dev.to API error", await devtoResponse.text());
        }

        // Process SO Data
        const parsedSoData = soQuestions.slice(0, 10).map((q: any) => ({
            external_id: `so_${q.question_id}`,
            platform: 'stackoverflow',
            title_en: q.title,
            content_en: q.body_markdown || q.body || 'No content provided',
            tags: q.tags || [],
            source_url: q.link,
            author_name: q.owner?.display_name,
            published_at: new Date(q.creation_date * 1000).toISOString(),
            image_url: q.owner?.profile_image
        }));

        // Process Dev.to Data
        const parsedDevtoData = devtoArticles.map((a: any) => ({
            external_id: `devto_${a.id}`,
            platform: 'devto',
            title_en: a.title,
            content_en: a.description || 'No content provided', // Using description since full body might require individual requests, but keeping it simple for now
            tags: a.tag_list || [],
            source_url: a.url,
            author_name: a.user?.name,
            published_at: new Date(a.published_at).toISOString(),
            image_url: a.cover_image || a.social_image
        }));

        const combinedData = [...parsedSoData, ...parsedDevtoData];

        const enrichedData = [];
        for (const item of combinedData) {
            // Process with AI one by one (could be parallelized but keep it simple to avoid rate limits)
            const aiResults = await processWithAI(item.content_en, item.title_en);
            enrichedData.push({
                ...item,
                title_ar: aiResults.title_ar,
                summary_ar: aiResults.summary_ar
            });
        }

        // Initialize Supabase Client for backend operation (service role or anon if mocked)
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const supabase = createClient(supabaseUrl, supabaseKey);

        // Batch Upsert
        const { error: dbError } = await supabase
            .from('ExternalKnowledgeHub')
            .upsert(enrichedData, { onConflict: 'external_id' });

        if (dbError) {
             console.error("Database Upsert Error", dbError);
             return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, count: enrichedData.length, data: enrichedData });

    } catch (e: any) {
        console.error("Cron Error", e);
        return NextResponse.json({ success: false, error: e.message }, { status: 500 });
    }
}
