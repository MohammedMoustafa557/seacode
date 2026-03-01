"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

export async function generateChallenge(topic: string) {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) throw new Error("API Key is missing");

    const genAI = new GoogleGenerativeAI(apiKey);
    // هنستخدم الموديل الجديد اللي شغال عندك في المنصة
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash"
    });

      const prompt = `
        You are an expert Coding Challenge Architect for SeaCode Academy E-Sports Arena.
        Create a UNIQUE and engaging coding challenge about "${topic}".
        
        ⚠️ CRITICAL RULES:
        1. Code MUST be pure Vanilla JavaScript (Node.js compatible). No React or imports.
        2. In "test_code", ONLY write the execution logic and test cases. Assume the student's function is already defined.
        3. DESCRIPTION FORMATTING (Crucial): The "description" MUST be in rich Markdown format. 
           - Include a creative backstory or scenario.
           - Include a relevant illustrative image using placeholder URLs (e.g., ![Concept](https://placehold.co/600x200/1e293b/ffffff?text=Coding+Challenge)).
           - Use bolding, lists, and code blocks for examples (Input/Output).

       CRITICAL RULES FOR GENERATING 'test_code':
1. NEVER use '==' or '===' to compare Arrays or Objects. 
2. ALWAYS use 'JSON.stringify(actual) === JSON.stringify(expected)' for any Array or Object comparisons.
3. The test code MUST be robust. Do not use complex external libraries.
4. If all test cases pass, print exactly "PASSED" to the console. If any fails, print "FAILED" and stop.
5. Ensure the test_code has perfect JavaScript syntax.
 
        Your task is to return ONLY a JSON object:
        {
          "title": "string (Catchy gaming style name)",
          "description": "string (Rich Markdown with image and examples)",
          "starter_code": "string (JS function signature ONLY)",
          "test_code": "string (JS test cases printing 'PASSED' or 'FAILED')",
          "estimated_minutes": 5 
        }
        
        `;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();

    // تنظيف الرد من أي Markdown
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    return {
      success: true,
      data: JSON.parse(text)
    };

  } catch (error: any) {
    console.error("AI Generation Error:", error);
    return { success: false, error: error.message };
  }
}