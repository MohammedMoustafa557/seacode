import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: Request) {
    try {
        // ==============================
        // 1️⃣ API KEY (Using Groq or OpenAI)
        // ==============================
        const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;

        if (!apiKey) {
            console.error("Missing AI API Key");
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
        // 6️⃣ OpenAI / Groq Setup
        // ==============================
        const openai = new OpenAI({
            baseURL: process.env.GROQ_API_KEY ? "https://api.groq.com/openai/v1" : undefined,
            apiKey: apiKey,
        });

        // ==============================
        // 7️⃣ Build Chat History
        // ==============================
        const formattedMessages = messages.map((msg: any) => ({
            role: msg.role === "assistant" ? "assistant" : "user",
            content: String(msg.content ?? ""),
        }));

        // Insert System Prompt at the beginning
        const chatMessages = [
            { role: "system", content: systemPrompt },
            ...formattedMessages
        ];

        // ==============================
        // 8️⃣ Send Message
        // ==============================
        const completion = await openai.chat.completions.create({
            messages: chatMessages as any,
            model: process.env.GROQ_API_KEY ? "llama-3.3-70b-versatile" : "gpt-4o-mini",
            response_format: { type: "json_object" },
        });

        let responseText = completion.choices[0]?.message?.content?.trim() || "{}";

        // ==============================
        // 9️⃣ Clean & Parse JSON
        // ==============================
        responseText = responseText.replace(/```json/gi, "").replace(/```/g, "").trim();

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