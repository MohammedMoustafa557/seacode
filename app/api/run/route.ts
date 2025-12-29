// app/api/run/route.ts
import { NextResponse } from "next/server";

// خريطة لضبط إصدارات اللغات (يمكن تعديلها حسب الحاجة)
const LANGUAGE_VERSIONS: Record<string, string> = {
    javascript: "18.15.0",
    typescript: "5.0.3",
    python: "3.10.0",
    java: "15.0.2",
    csharp: "6.12.0",
    php: "8.2.3",
    cpp: "10.2.0",
    go: "1.16.2",
    rust: "1.68.2",
};

// خريطة لتحويل أسماء اللغات من المحرر إلى أسماء Piston
const LANGUAGE_MAP: Record<string, string> = {
    javascript: "javascript",
    typescript: "typescript",
    html: "html", // HTML لا يعمل كمترجم، بل كمعاينة (سنعالج هذا في الفرونت إند)
    css: "css",
    python: "python",
    java: "java",
    csharp: "csharp",
    php: "php",
    cpp: "c++",
    go: "go",
    rust: "rust",
};

export async function POST(req: Request) {
    try {
        const { language, code } = await req.json();

        // إذا كانت اللغة HTML/CSS، لا نحتاج لسيرفر، المتصفح يعرضها
        if (language === "html" || language === "css") {
            return NextResponse.json({ output: "HTML/CSS runs in the browser preview." });
        }

        const runtimeLanguage = LANGUAGE_MAP[language] || language;
        const version = LANGUAGE_VERSIONS[runtimeLanguage] || "*";

        // إرسال الكود إلى Piston API (خدمة تنفيذ الأكواد)
        const response = await fetch("https://emkc.org/api/v2/piston/execute", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                language: runtimeLanguage,
                version: version,
                files: [
                    {
                        content: code,
                    },
                ],
            }),
        });

        const data = await response.json();

        if (data.run) {
            // دمج المخرجات (stdout) والأخطاء (stderr)
            const output = data.run.output || data.message || "No output";
            return NextResponse.json({ output });
        } else {
            return NextResponse.json({ output: "Error executing code" }, { status: 500 });
        }

    } catch (error: any) {
        return NextResponse.json({ output: `Server Error: ${error.message}` }, { status: 500 });
    }
}