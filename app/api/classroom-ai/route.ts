import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ⚠️ معطل مؤقتًا لتجنب أخطاء الكوكيز في العميل
// import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
    try {
        // ==============================
        // 1️⃣ API KEY
        // ==============================
        const apiKey =
            process.env.GEMINI_API_KEY ||
            process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            console.error("Missing Gemini API Key");
            return NextResponse.json(
                { action: "hint", reply: "Server configuration error." },
                { status: 500 }
            );
        }

        // ==============================
        // 2️⃣ Parse Body Safely
        // ==============================
        const body = await req.json().catch(() => null);

        if (!body || !Array.isArray(body.messages)) {
            return NextResponse.json(
                { action: "hint", reply: "Invalid request payload." },
                { status: 400 }
            );
        }

        const { messages, context = {} } = body;

        if (messages.length === 0) {
            return NextResponse.json(
                { action: "hint", reply: "No messages received." },
                { status: 400 }
            );
        }

        // ==============================
        // 3️⃣ Classroom Context (المعلومات القادمة من الكلاس روم)
        // ==============================
        const currentLanguage = context.language || "javascript";
        const currentCode = context.currentCode || "";
        const terminalOutput = context.terminalOutput || "";
        const challengeGoal = context.challengeGoal || "";

        // ==============================
        // 4️⃣ User (Static for stability)
        // ==============================
        const userName = "Engineer";

        // ==============================
        // 5️⃣ System Prompt (تم تحديثه ليدعم كل اللغات ديناميكياً)
        // ==============================
        const systemPrompt = `
You are the "SeaCode Polyglot Engine", a world-class expert in ALL programming languages (Python, JavaScript, C++, PHP, Java, etc.).

=== DYNAMIC ENVIRONMENT ===
You must adapt your thinking based on the current active language:
- [ACTIVE LANGUAGE]: ${currentLanguage}  <-- Priority 1: Use this language's rules and syntax.
- [STUDENT'S WORKSPACE CODE]: 
${currentCode || "The editor is empty."}
- [CLASSROOM TERMINAL OUTPUT]: 
${terminalOutput || "No output generated yet."}

=== ROLE & RULES ===
1. **Language Adaptability**: If the [ACTIVE LANGUAGE] is Python, respond as a Python expert. If it's JavaScript, respond as a JS expert. Do NOT assume JS if the context says otherwise.
2. **Contextual Analysis**: Look at the [STUDENT'S WORKSPACE CODE]. If it matches the [ACTIVE LANGUAGE], proceed. If there's a mismatch, politely point it out.
3. **Debugging**: Analyze the [CLASSROOM TERMINAL OUTPUT] specifically using the syntax and error patterns of ${currentLanguage}.
4. **Teaching Style**: Explain the logic clearly. Use hints first.
5. **JSON ONLY**: Return ONLY the raw JSON schema.

=== RESPONSE SCHEMA ===
- For Hints/Explanations: {"action":"hint","reply":"..."}
- For Code Fixes: {"action":"code","language":"...","code":"...","explanation":"..."}
- On Challenge Success: {"action":"success","reply":"..."}
`;

        // ==============================
        // 6️⃣ Gemini Setup
        // ==============================
        const genAI = new GoogleGenerativeAI(apiKey);

        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            systemInstruction: systemPrompt,
        });

        // ==============================
        // 7️⃣ Build Chat History (FIXED)
        // ==============================
        const lastMessage = messages.at(-1)?.content ?? "";

        const previousMessages = messages.slice(0, -1);
        const firstUserIndex = previousMessages.findIndex((m: any) => m.role === "user");

        const history = firstUserIndex !== -1
            ? previousMessages.slice(firstUserIndex).map((msg: any) => ({
                role: msg.role === "assistant" ? "model" : "user",
                parts: [{ text: String(msg.content ?? "") }],
            }))
            : [];

        const finalHistory = history.filter((msg, index, self) =>
            index === 0 || msg.role !== self[index - 1].role
        );

        const chat = model.startChat({ history: finalHistory });

        // ==============================
        // 8️⃣ Send Message
        // ==============================
        const result = await chat.sendMessage(lastMessage);
        let responseText = result.response.text();

        // ==============================
        // 9️⃣ Clean & Parse JSON
        // ==============================
        responseText = responseText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        try {
            const json = JSON.parse(responseText);
            return NextResponse.json(json);
        } catch {
            return NextResponse.json({
                action: "hint",
                reply: responseText,
            });
        }

    } catch (error: any) {
        console.error("❌ Classroom AI Fatal Error:", error.message || error);

        return NextResponse.json(
            {
                action: "hint",
                reply: `Internal error: ${error.message || "Try again."}`,
            },
            { status: 500 }
        );
    }
}