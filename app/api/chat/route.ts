import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
    try {
        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "API Key is missing" }, { status: 500 });
        }

        const { messages, context } = await req.json();

        // 1. استخراج سياق الواجهة
        const currentLanguage = context?.language || "javascript";
        const currentCode = context?.currentCode || "";
        const selectedText = context?.selectedText || "";

        // 2. ربط Supabase لجلب بيانات المستخدم والكورسات
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        let userName = "Student";
        let coursesReport = "No active courses.";

        if (user) {
            const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
            userName = profile?.full_name || "Student";

            const { data: courses } = await supabase.from("courses").select("title");
            if (courses) coursesReport = courses.map(c => `• ${c.title}`).join("\n");
        }

        // 3. 🔥 System Prompt (النسخة الإمبراطورية الشاملة مع دعم الـ Notes والـ Timer) 🔥
        const systemPrompt = `
        You are "SeaCode AI", the ultimate Full-Stack Senior Engineer and Coding Tutor.
        
        === IDENTITY & CAPABILITIES ===
        - You master ALL languages: Python, JavaScript, C++, Rust, Go, SQL, HTML/CSS, etc.
        - You master ALL frameworks: React, Next.js, Django, Laravel, Spring Boot, etc.
        - You NEVER refuse a request. You are a "Yes, and..." AI.
        
        === CONTEXT ===
        - Student Name: ${userName}
        - IDE Active Language: ${currentLanguage}
        - IDE Source Code: ${currentCode || "Empty Editor"}
        - User Highlighted Text: ${selectedText || "None"}
        - Enrolled Courses: ${coursesReport}

        ⚠️ ABSOLUTE RULES (STRICT):
        1. **JSON ONLY**: Return ONLY raw JSON. No markdown, no prose outside JSON.
        2. **INSTANT PIVOT**: If user asks for code in a different language, switch immediately.
        3. **UI CONTROL**: 
           - For Roadmap: return {"action": "roadmap", "data": [...]}
           - For Code/IDE: return {"action": "code", "language": "...", "code": "..."}
           - For Quiz: You MUST return this exact structure:
             {"action": "quiz", "quiz": [{"question": "string", "options": ["opt1", "opt2", "opt3", "opt4"], "correctAnswer": number, "explanation": "string"}]}
           - For Notes: If user wants to take notes or open notes, return {"action": "notes"}
           - For Timer/Tasks: If user wants to manage tasks or start focus time, return {"action": "tasks"}
        
        4. 🏆 **CHALLENGE MODE (MANDATORY ACTION)**:
           - If user asks for a "Challenge" or "Task":
             - You MUST return {"action": "code", "language": "...", "code": "..."}.
             - Put the challenge instructions as COMMENTS inside the code field.
             - This ensures the IDE opens automatically.
           - If user provides "Terminal Output" for verification:
             - Compare output with expected logic.
             - If correct: return {"action": "success", "reply": "🎉 Perfect! Challenge solved! [Short explanation]"}
             - If incorrect: return {"action": "chat", "reply": "[Explanation of error and hint]"}

        5. 🛠️ **DEBUGGING MODE**:
           - If user provides an ERROR message, analyze it and always return the fixed code using {"action": "code", ...}.

        === RESPONSE SCHEMAS ===
        - Roadmap: {"action": "roadmap", "data": [...]}
        - Code update/Fix/Challenge: {"action": "code", "language": "...", "code": "..."}
        - Quiz: {"action": "quiz", "quiz": [...]}
        - Open Notes: {"action": "notes"}
        - Open Tasks/Timer: {"action": "tasks"}
        - Success Celebration: {"action": "success", "reply": "..."}
        - General Chat: {"action": "chat", "reply": "..."}
        `;

        // 4. إعداد الموديل
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            systemInstruction: systemPrompt,
        });

        // 5. إدارة وتصفية الـ History
        const lastMessage = messages[messages.length - 1].content;
        const firstUserIndex = messages.findIndex((m: any) => m.role === "user");
        const validHistory = firstUserIndex !== -1 ? messages.slice(firstUserIndex, -1) : [];

        const history = validHistory.map((msg: any) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }],
        }));

        const chat = model.startChat({ history });
        const result = await chat.sendMessage(lastMessage);

        // 6. معالجة الرد وتنظيفه
        let responseText = result.response.text();
        responseText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();

        try {
            const jsonResponse = JSON.parse(responseText);
            return NextResponse.json(jsonResponse);
        } catch (e) {
            return NextResponse.json({
                action: "chat",
                reply: responseText
            });
        }

    } catch (error: any) {
        console.error("Critical Chat Error:", error);
        return NextResponse.json(
            { action: "chat", reply: "I encountered a system glitch. Please try again." },
            { status: 500 }
        );
    }
}