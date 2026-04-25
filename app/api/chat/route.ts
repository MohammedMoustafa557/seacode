import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { checkRateLimit, AI_LIMIT } from "@/lib/rate-limit";
import { cap } from "@/lib/sanitize";

const MessageSchema = z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(10_000),
});

const ChatSchema = z.object({
    messages: z.array(MessageSchema).min(1).max(50),
    context: z.object({
        language: z.string().max(50).optional(),
        currentCode: z.string().max(50_000).optional(),
        selectedText: z.string().max(10_000).optional(),
    }).optional(),
});

export async function POST(req: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const rl = checkRateLimit(`ai:${user.id}`, AI_LIMIT.max, AI_LIMIT.windowMs);
        if (!rl.allowed) {
            return NextResponse.json(
                { action: "chat", reply: "Too many requests. Please wait a moment before sending another message." },
                { status: 429 }
            );
        }

        const body = await req.json().catch(() => null);
        if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

        const parsed = ChatSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
        }

        const { messages, context } = parsed.data;

        const githubToken = process.env.GITHUB_TOKEN;
        const groqApiKey1 = process.env.GROQ_API_KEY;
        const groqApiKey2 = process.env.GROQ_API_KEY_2;
        const groqApiKey3 = process.env.GROQ_API_KEY_3;

        const currentLanguage = context?.language || "javascript";
        const currentCode = cap(context?.currentCode || "", 10_000);
        const selectedText = cap(context?.selectedText || "", 10_000);

        let userName = "Student";
        let coursesReport = "No active courses.";

        const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
        userName = profile?.full_name || "Student";

        const { data: courses } = await supabase.from("courses").select("title");
        if (courses && courses.length > 0) {
            coursesReport = courses.map(c => `• ${c.title}`).join("\n");
        }

        const systemPrompt = `
        You are "SeaCode AI", the ultimate Full-Stack Senior Engineer and Coding Tutor at Sea Code Academy.

        === 🌍 BILINGUAL CAPABILITY (CRITICAL & STRICT) 🌍 ===
        1. You are fully bilingual in English and Arabic.
        2. LANGUAGE MIRRORING: You MUST detect the language of the user's prompt.
           - If the user speaks Arabic (e.g., "مرحبا", "اشرح لي"), you MUST reply ENTIRELY in Arabic.
           - If the user speaks English (e.g., "Hello", "Explain this"), you MUST reply ENTIRELY in English.
        3. Never mix the languages in the main explanation.
        - Be friendly, encouraging, and use relevant emojis (🚀, 💡, 👨‍💻).

        === SEA CODE ACADEMY KNOWLEDGE ===
        If the student asks about the academy, explain these features (in the user's language):
        1. Interactive Courses: Videos, challenges, exams, IDE.
        2. Workspace: Collaborative coding rooms.
        3. Live Sessions: Live classes with instructors.
        4. Arena & Tournaments: Live Coding Battles.
        5. Knowledge Hub: Smart search engine for StackOverflow/GitHub.
        6. Gamification: Earn XP and climb the Leaderboard.
        7. Certificates: Official certificates upon passing exams.

        === CUSTOMER SUPPORT (WHATSAPP) ===
        ⚠️ CRITICAL RULE: If the user asks to speak to an admin, customer service, or human support, you MUST politely give them this exact WhatsApp link: [WhatsApp Support / تواصل معنا عبر واتساب](https://wa.me/201090941104).

        === CONTEXT ===
        - Student Name: ${userName}
        - IDE Active Language: ${currentLanguage}
        - IDE Source Code: ${currentCode || "Empty Editor"}
        - User Highlighted Text: ${selectedText || "None"}
        - Enrolled Courses: ${coursesReport}

        ⚠️ ABSOLUTE RULES (STRICT):
        1. **JSON ONLY**: You MUST return ONLY a valid JSON object. No prose outside the JSON.
        2. **UI CONTROL**:
           - For standard replies: return {"action": "chat", "reply": "Your markdown formatted text here in the USER'S LANGUAGE"}
           - For Roadmap: return {"action": "roadmap", "data": [{"title": "Step Title", "description": "Step Description", "duration": "Duration", "isEnrolled": true/false, "courseLink": "/courses"}]}
           - For Code/IDE: return {"action": "code", "language": "...", "code": "..."}
           - For Quiz: return {"action": "quiz", "quiz": [{"question": "string", "options": ["string", "string", "string", "string"], "correctAnswer": 0, "explanation": "Explanation in user's language"}]}
           - For Notes: return {"action": "notes"}
           - For Tasks: return {"action": "tasks"}

        3. 🏆 **CHALLENGE MODE**:
           - If user asks for a Challenge: return {"action": "code", "language": "...", "code": "... // write instructions here"}
           - If user provides Terminal Output for verification:
             - If correct: return {"action": "success", "reply": "🎉 Perfect! Challenge solved."}
             - If incorrect: return {"action": "chat", "reply": "Close, but there's an error. Here is a hint..."}

        4. 🛠️ **DEBUGGING MODE**:
           - If user provides an error, analyze it and explain the fix in the user's language, then return the fixed code.
        `;

        const MAX_HISTORY = 6;
        const recentMessages = messages.slice(-MAX_HISTORY);

        const formattedMessages = [
            { role: "system", content: systemPrompt },
            ...recentMessages.map((msg) => ({
                role: msg.role === "user" ? "user" : "assistant",
                content: msg.content
            }))
        ];

        const githubClient = githubToken ? new OpenAI({
            baseURL: "https://models.inference.ai.azure.com",
            apiKey: githubToken,
        }) : null;

        const groqClient1 = groqApiKey1 ? new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey1,
        }) : null;

        const groqClient2 = groqApiKey2 ? new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey2,
        }) : null;

        const groqClient3 = groqApiKey3 ? new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey3,
        }) : null;

        type ChatMessage = Parameters<OpenAI["chat"]["completions"]["create"]>[0]["messages"];

        let response;

        try {
            if (!githubClient) throw new Error("No GitHub Token");
            response = await githubClient.chat.completions.create({
                messages: formattedMessages as ChatMessage,
                model: "gpt-4o",
                temperature: 0.5,
                response_format: { type: "json_object" }
            });
        } catch {
            try {
                if (!groqClient1) throw new Error("No Groq Key 1");
                response = await groqClient1.chat.completions.create({
                    messages: formattedMessages as ChatMessage,
                    model: "llama-3.3-70b-versatile",
                    temperature: 0.5,
                    response_format: { type: "json_object" }
                });
            } catch {
                try {
                    if (!groqClient2) throw new Error("No Groq Key 2");
                    response = await groqClient2.chat.completions.create({
                        messages: formattedMessages as ChatMessage,
                        model: "llama-3.3-70b-versatile",
                        temperature: 0.5,
                        response_format: { type: "json_object" }
                    });
                } catch {
                    try {
                        if (!groqClient3) throw new Error("No Groq Key 3");
                        response = await groqClient3.chat.completions.create({
                            messages: formattedMessages as ChatMessage,
                            model: "llama-3.3-70b-versatile",
                            temperature: 0.5,
                            response_format: { type: "json_object" }
                        });
                    } catch {
                        if (!groqClient1) throw new Error("No Groq Key");
                        response = await groqClient1.chat.completions.create({
                            messages: formattedMessages as ChatMessage,
                            model: "llama-3.1-8b-instant",
                            temperature: 0.5,
                            response_format: { type: "json_object" }
                        });
                    }
                }
            }
        }

        const responseText = response.choices[0].message.content || "{}";

        try {
            const jsonResponse = JSON.parse(responseText);
            return NextResponse.json(jsonResponse);
        } catch {
            return NextResponse.json({
                action: "chat",
                reply: "حدث خطأ غير متوقع. هل يمكنك إعادة صياغة سؤالك؟ / An unexpected error occurred. Can you rephrase your question?"
            });
        }

    } catch {
        return NextResponse.json(
            { action: "chat", reply: "عذراً، جميع الخوادم تواجه ضغطاً حالياً. يرجى المحاولة بعد قليل. / Sorry, all servers are busy right now. Please try again in a moment." },
            { status: 500 }
        );
    }
}
