import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/utils/supabase/server";
import { checkRateLimit, AI_LIMIT } from "@/lib/rate-limit";
import { cap } from "@/lib/sanitize";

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
                { action: "hint", reply: "Too many requests. Please wait a moment before sending another message." },
                { status: 429 }
            );
        }

        const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { action: "hint", reply: "Server configuration error." },
                { status: 500 }
            );
        }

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

        const currentLanguage = context.language || "javascript";
        const currentCode = cap(context.currentCode || "", 10_000);
        const terminalOutput = cap(context.terminalOutput || "", 10_000);

        const systemPrompt = `
You are the "SeaCode Polyglot Engine", a world-class expert in ALL programming languages (Python, JavaScript, C++, PHP, Java, etc.).

=== DYNAMIC ENVIRONMENT ===
You must adapt your thinking based on the current active language:
- [ACTIVE LANGUAGE]: ${currentLanguage}
- [STUDENT'S WORKSPACE CODE]:
${currentCode || "The editor is empty."}
- [CLASSROOM TERMINAL OUTPUT]:
${terminalOutput || "No output generated yet."}

=== ROLE & RULES ===
1. **Language Adaptability**: If the [ACTIVE LANGUAGE] is Python, respond as a Python expert.
2. **Contextual Analysis**: Look at the [STUDENT'S WORKSPACE CODE].
3. **Debugging**: Analyze the [CLASSROOM TERMINAL OUTPUT] using ${currentLanguage} error patterns.
4. **Teaching Style**: Explain the logic clearly. Use hints first.
5. **JSON ONLY**: Return ONLY the raw JSON schema.

=== RESPONSE SCHEMA ===
- For Hints/Explanations: {"action":"hint","reply":"..."}
- For Code Fixes: {"action":"code","language":"...","code":"...","explanation":"..."}
- On Challenge Success: {"action":"success","reply":"..."}
`;

        const openai = new OpenAI({
            baseURL: process.env.GROQ_API_KEY ? "https://api.groq.com/openai/v1" : undefined,
            apiKey: apiKey,
        });

        const formattedMessages = messages.map((msg: { role: string; content: unknown }) => ({
            role: msg.role === "assistant" ? "assistant" : "user",
            content: String(msg.content ?? ""),
        }));

        const chatMessages = [
            { role: "system", content: systemPrompt },
            ...formattedMessages
        ];

        const completion = await openai.chat.completions.create({
            messages: chatMessages as Parameters<typeof openai.chat.completions.create>[0]["messages"],
            model: process.env.GROQ_API_KEY ? "llama-3.3-70b-versatile" : "gpt-4o-mini",
            response_format: { type: "json_object" },
        });

        let responseText = completion.choices[0]?.message?.content?.trim() || "{}";
        responseText = responseText.replace(/```json/gi, "").replace(/```/g, "").trim();

        try {
            const json = JSON.parse(responseText);
            return NextResponse.json(json);
        } catch {
            return NextResponse.json({ action: "hint", reply: responseText });
        }

    } catch {
        return NextResponse.json(
            { action: "hint", reply: "Internal error. Please try again." },
            { status: 500 }
        );
    }
}
