import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const { code, question } = await request.json();

    if (!code) {
      return NextResponse.json({ error: "Code is required" }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Gemini API Key is missing on server." },
        { status: 500 }
      );
    }

    const fullPrompt = `
You are an expert AI code reviewer and tutor. Your task is to analyze the provided code snippet and return a structured JSON object.
The JSON object must have the following structure: { "score": number, "strengthPoints": string[], "cleanCodeTips": string[], "explanation": string }.

1. score: Number from 0–100
2. strengthPoints: 2–3 positive points
3. cleanCodeTips: 2–3 improvement tips
4. explanation: Explain the code or answer the user's question.

Return ONLY JSON in the following format:

\`\`\`json
{
  "score": 85,
  "strengthPoints": ["Good structure"],
  "cleanCodeTips": ["Consider simplifying logic"],
  "explanation": "Your code does..."
}
\`\`\`

---
Code:
\`\`\`
${code}
\`\`\`
${question ? `User Question: "${question}"` : ""}
`;

    // ⚡ الموديل الجديد الشغّال حالياً (حل مشكلة 404)
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
    });

    // طلب المحتوى
    const result = await model.generateContent(fullPrompt);
    const aiResponse = result.response.text();

    if (!aiResponse) {
      throw new Error("Failed to get a response from AI.");
    }

    // استخراج JSON
    const jsonMatch =
      aiResponse.match(/```json\n?([\s\S]*?)\n?```/) ||
      aiResponse.match(/```\n?([\s\S]*?)\n?```/);

    let jsonString = jsonMatch?.[1] || aiResponse.trim();

    try {
      const parsed = JSON.parse(jsonString);
      return NextResponse.json(parsed);
    } catch (err) {
      console.error("JSON Parse Error:", err, "Response:", aiResponse);
      return NextResponse.json({
        score: 0,
        strengthPoints: [],
        cleanCodeTips: ["Could not parse AI response properly."],
        explanation: aiResponse,
      });
    }
  } catch (error: any) {
    console.error("Error in /api/ai/analyze:", error);
    return NextResponse.json(
      {
        error:
          error.message ||
          "An internal server error occurred while analyzing the code.",
      },
      { status: 500 }
    );
  }
}
