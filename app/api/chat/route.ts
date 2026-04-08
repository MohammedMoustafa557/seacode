import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
    try {
        // 1. جلب المفاتيح من ملف .env
        const githubToken = process.env.GITHUB_TOKEN;
        const groqApiKey1 = process.env.GROQ_API_KEY;
        const groqApiKey2 = process.env.GROQ_API_KEY_2;
        const groqApiKey3 = process.env.GROQ_API_KEY_3; // 🔥 المفتاح الثالث الجديد

        const { messages, context } = await req.json();

        const currentLanguage = context?.language || "javascript";
        const currentCode = context?.currentCode || "";
        const selectedText = context?.selectedText || "";

        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        let userName = "Student";
        let coursesReport = "No active courses.";

        if (user) {
            const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
            userName = profile?.full_name || "Student";

            const { data: courses } = await supabase.from("courses").select("title");
            if (courses && courses.length > 0) {
                coursesReport = courses.map(c => `• ${c.title}`).join("\n");
            }
        }

        // 🔥 تعليمات صارمة لدعم اللغتين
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

        // 🛡️ إدارة الذاكرة: نأخذ آخر 6 رسائل فقط لحماية الباقات
        const MAX_HISTORY = 6;
        const recentMessages = messages.slice(-MAX_HISTORY);

        const formattedMessages = [
            { role: "system", content: systemPrompt },
            ...recentMessages.map((msg: any) => ({
                role: msg.role === "user" ? "user" : "assistant",
                content: msg.content
            }))
        ];

        // ==========================================
        // إعداد عملاء الـ API (Clients)
        // ==========================================
        const githubClient = new OpenAI({
            baseURL: "https://models.inference.ai.azure.com",
            apiKey: githubToken || "dummy_key",
        });

        const groqClient1 = new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey1 || "dummy_key",
        });

        const groqClient2 = new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey2 || "dummy_key",
        });

        const groqClient3 = new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: groqApiKey3 || "dummy_key",
        });

        let response;

        // 🚀🔥 نظام الحماية الخماسي (5-Tier Fallback Routing) 🔥🚀
        try {
            // 🥇 المستوى 1: GitHub API (gpt-4o)
            console.log("🔄 Level 1: Attempting GitHub API (gpt-4o)...");
            if (!githubToken) throw new Error("No GitHub Token");

            response = await githubClient.chat.completions.create({
                messages: formattedMessages,
                model: "gpt-4o",
                temperature: 0.5,
                response_format: { type: "json_object" }
            });

        } catch (errorLevel1: any) {
            console.warn("⚠️ Level 1 Failed (GitHub). Switching to Groq Account 1 (70B)...", errorLevel1.message);

            try {
                // 🥈 المستوى 2: Groq Account 1 (70B)
                console.log("🔄 Level 2: Attempting Groq Account 1 (70B)...");
                if (!groqApiKey1) throw new Error("No Groq Key 1");

                response = await groqClient1.chat.completions.create({
                    messages: formattedMessages,
                    model: "llama-3.3-70b-versatile",
                    temperature: 0.5,
                    response_format: { type: "json_object" }
                });

            } catch (errorLevel2: any) {
                console.warn("⚠️ Level 2 Failed (Groq Acc 1 - 70B). Switching to Groq Account 2 (70B)...", errorLevel2.message);

                try {
                    // 🥉 المستوى 3: Groq Account 2 (70B)
                    console.log("🔄 Level 3: Attempting Groq Account 2 (70B)...");
                    if (!groqApiKey2) throw new Error("No Groq Key 2");

                    response = await groqClient2.chat.completions.create({
                        messages: formattedMessages,
                        model: "llama-3.3-70b-versatile",
                        temperature: 0.5,
                        response_format: { type: "json_object" }
                    });

                } catch (errorLevel3: any) {
                    console.warn("⚠️ Level 3 Failed (Groq Acc 2 - 70B). Switching to Groq Account 3 (70B)...", errorLevel3.message);

                    try {
                        // 🏅 المستوى 4: Groq Account 3 (70B)
                        console.log("🔄 Level 4: Attempting Groq Account 3 (70B)...");
                        if (!groqApiKey3) throw new Error("No Groq Key 3");

                        response = await groqClient3.chat.completions.create({
                            messages: formattedMessages,
                            model: "llama-3.3-70b-versatile",
                            temperature: 0.5,
                            response_format: { type: "json_object" }
                        });

                    } catch (errorLevel4: any) {
                        console.warn("⚠️ Level 4 Failed (Groq Acc 3 - 70B). Switching to ultimate fallback Groq (8B)...", errorLevel4.message);

                        try {
                            // 🏃‍♂️ المستوى 5: Groq Account 1 (8B) - الموديل السريع للطوارئ القصوى
                            console.log("🔄 Level 5: Attempting Groq Account 1 (8B)...");
                            response = await groqClient1.chat.completions.create({
                                messages: formattedMessages,
                                model: "llama-3.1-8b-instant",
                                temperature: 0.5,
                                response_format: { type: "json_object" }
                            });

                        } catch (errorLevel5: any) {
                            console.error("❌ 🚨 ALL 5 LEVELS FAILED! 🚨 ❌", errorLevel5.message);
                            throw errorLevel5; // كل حاجة وقعت!
                        }
                    }
                }
            }
        }

        const responseText = response.choices[0].message.content || "{}";

        try {
            const jsonResponse = JSON.parse(responseText);
            return NextResponse.json(jsonResponse);
        } catch (e) {
            console.error("JSON Parsing Error:", e, "Raw Text:", responseText);
            return NextResponse.json({
                action: "chat",
                reply: "حدث خطأ غير متوقع. هل يمكنك إعادة صياغة سؤالك؟ / An unexpected error occurred. Can you rephrase your question?"
            });
        }

    } catch (error: any) {
        console.error("Critical Chat Error:", error);
        return NextResponse.json(
            { action: "chat", reply: "عذراً، جميع الخوادم تواجه ضغطاً حالياً. يرجى المحاولة بعد قليل. / Sorry, all servers are busy right now. Please try again in a moment." },
            { status: 500 }
        );
    }
}