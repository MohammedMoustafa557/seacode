// app/api/run/route.ts
import { NextResponse } from "next/server";

// نفس الرابط الثابت المستخدم في code-executor (Chat AI)
const RUNNER_URL = "https://seacode-runner.onrender.com/execute";

export async function POST(req: Request) {
    try {
        const { language, code } = await req.json();

        // إذا كانت اللغة HTML/CSS، لا نحتاج لسيرفر، المتصفح يعرضها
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
            console.error("[api/run] Runner error:", msg);
            return NextResponse.json({ output: msg }, { status: 500 });
        }
        return NextResponse.json({ output: msg || "Execution completed (no output)." });
    } catch (error: any) {
        console.error("[api/run] Exception:", error?.message);
        return NextResponse.json(
            { output: `Server Error: ${error.message}` },
            { status: 500 }
        );
    }
}