"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

export async function generateQuizQuestionsWithAI(lessonTitle: string, lessonContent: string) {
    try {
        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            throw new Error("Missing Gemini API Key");
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            systemInstruction: `You are an expert instructor creating quiz questions for a programming course.
You must return a raw JSON array of question objects (do not wrap in markdown \`\`\`json).
Each question object MUST have:
- question_text: string
- question_type: 'multiple_choice'
- options: array of objects with id (string '1', '2', '3', '4') and text (string)
- correct_answer: string (the id of the correct option)

Create exactly 3 relevant questions based on the title and context.`
        });

        const prompt = `Lesson Title: ${lessonTitle}\n\nLesson Context/Content:\n${lessonContent || "Generate general but relevant programming questions for this topic."}`;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();

        text = text.replace(/```json/gi, "").replace(/```/g, "").trim();

        return JSON.parse(text);
    } catch (error: any) {
        console.error("AI Generation Error:", error);
        throw new Error(error.message || "Failed to generate questions");
    }
}
