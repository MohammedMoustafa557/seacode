import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
    try {
        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "API Key is missing" }, { status: 500 });
        }

        const { messages } = await req.json();
        const supabase = await createClient();

        // 1. جلب بيانات المستخدم
        const { data: { user } } = await supabase.auth.getUser();

        // إذا لم يكن مسجلاً، نعتبره Guest لكن نفضل التسجيل لعمل المميزات
        if (!user) {
            return NextResponse.json({
                action: "chat",
                reply: "Please log in to access your personalized roadmap and workspace."
            });
        }

        // جلب تفاصيل البروفايل
        const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        // 2. جلب الكورسات والاشتراكات (للسياق)
        const { data: enrollments } = await supabase
            .from("enrollments")
            .select("*, courses(title, level)")
            .eq("user_id", user.id);

        const enrolledCourses = enrollments?.map((e: any) => e.courses.title).join(", ") || "None";
        const userName = profile?.full_name || user.email?.split('@')[0] || "Student";

        // 3. System Prompt (هندسة التلقين لـ Gemini)
        // نطلب منه الرد بـ JSON حصراً
        const systemPrompt = `
        You are "SeaCode AI", an intelligent coding tutor and workspace assistant.
        
        --- 👤 STUDENT CONTEXT ---
        Name: ${userName}
        Role: ${profile?.role || "Student"}
        Enrolled In: ${enrolledCourses}
        
        --- 🤖 CONTROL INSTRUCTIONS ---
        You have control over the user's UI. You MUST reply in a strict JSON format.
        Based on the user's request, choose one of the following actions:

        1. **Roadmap**: If the user asks for a learning path, plan, or "what should I learn next".
           JSON: { "action": "roadmap", "data": [ { "title": "Step 1", "status": "current", "desc": "..." }, ... ] }

        2. **Code/Debug**: If the user asks for code, debugging, or fixing errors.
           JSON: { "action": "code", "code": "// Your code here..." }

        3. **Notes**: If the user asks to open notes, save text, or use a scratchpad.
           JSON: { "action": "notes" }

        4. **Chat**: For general questions, greetings, or explanations without code blocks.
           JSON: { "action": "chat", "reply": "Your explanation here..." }

        --- ⚠️ IMPORTANT ---
        - DO NOT use Markdown formatting in the JSON response (no \`\`\`json).
        - RETURN ONLY RAW JSON.
        `;

        // 4. إعداد Gemini
        const genAI = new GoogleGenerativeAI(apiKey);

        // نستخدم gemini-1.5-flash لأنه يدعم JSON Mode وسريع جداً
        // يمكنك تغييرها لـ gemini-1.5-pro لذكاء أعلى
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            systemInstruction: systemPrompt,
            generationConfig: {
                responseMimeType: "application/json", // 🔥 هذا السطر يضمن الرد بـ JSON
            }
        });

        // 5. تحويل الرسائل لتنسيق Gemini
        // Gemini يستخدم "user" و "model" بدلاً من "assistant"
        const chatHistory = messages.slice(0, -1).map((msg: any) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }],
        }));

        const lastMessage = messages[messages.length - 1].content;

        // 6. إرسال الطلب
        const chat = model.startChat({ history: chatHistory });
        const result = await chat.sendMessage(lastMessage);

        // استخراج النص (الذي هو JSON الآن)
        const responseText = result.response.text();

        // محاولة تحويل النص لـ Object للتأكد
        let jsonResponse;
        try {
            jsonResponse = JSON.parse(responseText);
        } catch (e) {
            console.error("Failed to parse Gemini JSON:", responseText);
            // Fallback في حالة الخطأ
            jsonResponse = { action: "chat", reply: responseText };
        }

        // 7. إرسال الرد للـ Frontend
        return NextResponse.json(jsonResponse);

    } catch (error: any) {
        console.error("Gemini API Error:", error);
        return NextResponse.json(
            { action: "chat", reply: "Sorry, I encountered an error connecting to my brain." },
            { status: 500 }
        );
    }
}