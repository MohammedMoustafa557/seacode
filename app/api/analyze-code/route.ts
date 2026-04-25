import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";
import { checkRateLimit, AI_LIMIT } from "@/lib/rate-limit";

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

        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
        }

        const body = await req.json().catch(() => null);
        if (!body || !Array.isArray(body.messages)) {
            return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
        }

        const { messages } = body;

        const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

        const { data: enrollments } = await supabase
            .from("enrollments")
            .select("courses(title, level)")
            .eq("user_id", user.id);

        // Supabase returns joined rows; handle both single-object and array variants
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const enrolledCourses = enrollments?.map((e: any) => {
            const c = e.courses;
            if (!c) return null;
            return Array.isArray(c) ? c[0]?.title : c.title;
        }).filter(Boolean).join(", ") || "None";
        const userName = profile?.full_name || user.email?.split('@')[0] || "Student";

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

        const genAI = new GoogleGenerativeAI(apiKey);

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            systemInstruction: systemPrompt,
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const chatHistory = messages.slice(0, -1).map((msg: { role: string; content: string }) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }],
        }));

        const lastMessage = messages[messages.length - 1].content;

        const chat = model.startChat({ history: chatHistory });
        const result = await chat.sendMessage(lastMessage);

        const responseText = result.response.text();

        let jsonResponse: Record<string, unknown>;
        try {
            jsonResponse = JSON.parse(responseText);
        } catch {
            jsonResponse = { action: "chat", reply: responseText };
        }

        return NextResponse.json(jsonResponse);

    } catch {
        return NextResponse.json(
            { action: "chat", reply: "Sorry, an error occurred. Please try again." },
            { status: 500 }
        );
    }
}
