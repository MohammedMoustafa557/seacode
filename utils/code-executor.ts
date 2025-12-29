export async function executeCode(language: string, sourceCode: string) {
    // خريطة لتحويل أسماء اللغات لما يتوقعه Piston API
    const langMap: Record<string, string> = {
        "python": "python",
        "javascript": "javascript",
        "typescript": "typescript",
        "cpp": "cpp",
        "java": "java",
    };

    try {
        const response = await fetch("https://emkc.org/api/v2/piston/execute", {
            method: "POST",
            body: JSON.stringify({
                language: langMap[language] || language,
                version: "*", // استخدام أحدث نسخة متاحة
                files: [{ content: sourceCode }],
            }),
        });

        const data = await response.json();
        return data.run.output || data.run.stderr || "No output";
    } catch (error) {
        console.error("Execution Error:", error);
        return "Failed to run code. Check your internet connection.";
    }
}