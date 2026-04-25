import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { checkRateLimit, AI_LIMIT } from "@/lib/rate-limit";

const RUNNER_URL = process.env.PISTON_API_URL || "https://seacode-runner.onrender.com/execute";

const RunSchema = z.object({
    language: z.string().min(1).max(50),
    code: z.string().max(50_000),
});

export async function POST(req: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const rl = checkRateLimit(`run:${user.id}`, AI_LIMIT.max, AI_LIMIT.windowMs);
        if (!rl.allowed) {
            return NextResponse.json(
                { output: "Too many requests. Please wait before running more code." },
                { status: 429 }
            );
        }

        const body = await req.json().catch(() => null);
        if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

        const parsed = RunSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
        }

        const { language, code } = parsed.data;

        if (language === "html" || language === "css") {
            return NextResponse.json({ output: "HTML/CSS runs in the browser preview." });
        }

        const response = await fetch(RUNNER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ language, code }),
        });

        const data = await response.json();

        if (data.output !== undefined) {
            return NextResponse.json({ output: data.output });
        }

        const msg = data.error || data.message || (response.ok ? "No output" : `HTTP ${response.status}`);
        if (!response.ok) {
            return NextResponse.json({ output: msg }, { status: 500 });
        }
        return NextResponse.json({ output: msg || "Execution completed (no output)." });
    } catch {
        return NextResponse.json(
            { output: "An error occurred while executing your code. Please try again." },
            { status: 500 }
        );
    }
}
