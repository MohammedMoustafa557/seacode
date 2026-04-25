import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const RUNNER_URL = "https://seacode-runner.onrender.com/execute";

export async function POST(req: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { language, code } = await req.json();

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
    } catch (error: unknown) {
        console.error("[api/run] Exception:", error instanceof Error ? error.message : error);
        return NextResponse.json(
            { output: "An error occurred while executing your code. Please try again." },
            { status: 500 }
        );
    }
}
