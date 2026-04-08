"use server";

import OpenAI from "openai";

export async function generateQuizQuestionsWithAI(lessonTitle: string, lessonContent: string, customInstructions: string = "") {
    try {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            throw new Error("Missing GROQ_API_KEY");
        }

        const openai = new OpenAI({
            baseURL: "https://api.groq.com/openai/v1",
            apiKey: apiKey,
        });

        const systemInstruction = `You are an expert instructor creating quiz questions for a programming course.
You must return a JSON object with a 'questions' key containing an array of question objects.
Each question object MUST have:
- question_text: string
- question_type: 'multiple_choice'
- options: array of objects with id (string '1', '2', '3', '4') and text (string)
- correct_answer: string (the id of the correct option)

Create exactly 3 relevant questions based on the title and context. Your entire response must be valid JSON format.`;

        const prompt = `Lesson Title: ${lessonTitle}\n\nLesson Context/Content:\n${lessonContent || "Generate general but relevant programming questions for this topic."}\n\nCustom Instructions from Instructor:\n${customInstructions || "None."}`;

        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: systemInstruction },
                { role: "user", content: prompt }
            ],
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" },
        });

        let text = completion.choices[0]?.message?.content?.trim() || "[]";

        // Strip markdown if the model hallucinates it despite the instruction
        text = text.replace(/```json/gi, "").replace(/```/g, "").trim();

        // If the model wrapped the array in an object (e.g. {"questions": []}), extract it.
        const parsed = JSON.parse(text);
        if (parsed.questions && Array.isArray(parsed.questions)) {
             return parsed.questions;
        }

        return parsed;
    } catch (error: any) {
        console.error("AI Generation Error:", error);
        throw new Error(error.message || "Failed to generate questions");
    }
}
