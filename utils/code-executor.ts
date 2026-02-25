export async function executeCode(language: string, sourceCode: string) {

    // 1. معاينة HTML/CSS في المتصفح فوراً
    if (language === 'html' || language === 'css') {
        return "HTML/CSS runs in browser preview mode.";
    }

    // 2. رابط السيرفر ثابت (نفس الفكرة في Workspace /api/run)
    const RUNNER_URL = "https://seacode-runner.onrender.com/execute";

    try {
        const response = await fetch(RUNNER_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                language: language,
                code: sourceCode
            }),
        });

        const data = await response.json();

        // 3. إرجاع النتيجة
        if (data.output) {
            return data.output;
        } else {
            return "Execution completed successfully (No Output).";
        }

    } catch (error) {
        console.error("Runner Error:", error);
        return "Failed to connect to the server. (It might be waking up, try again in 30s)";
    }
}