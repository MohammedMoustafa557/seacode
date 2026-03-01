"use server";

import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

// Define the schema for the challenge data
const challengeSchema = z.object({
  title: z.string().describe("A short, catchy title for the coding challenge."),
  description: z.string().describe("A clear, concise description of the problem and requirements."),
  starter_code: z.string().describe("The initial code provided to the user (e.g., function signature)."),
  test_code: z.string().describe("Code that tests the user's solution. It should print 'PASSED' if all tests pass."),
});

export async function generateChallenge(topic: string) {
  try {
    // Check for API key presence to provide helpful error
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Missing Google API Key (GOOGLE_API_KEY or GEMINI_API_KEY)");
    }

    // Polyfill for the SDK if needed
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY && apiKey) {
        process.env.GOOGLE_GENERATIVE_AI_API_KEY = apiKey;
    }

    // Use the google provider. It typically reads GOOGLE_API_KEY automatically.
    // We will use 'gemini-1.5-flash' as a safe, fast model.
    const result = await generateObject({
      model: google('gemini-1.5-flash'),
      schema: challengeSchema,
      prompt: `Create a coding challenge about "${topic}".
      The target language is JavaScript.

      Requirements:
      1. title: Short and exciting.
      2. description: Explain input/output and edge cases.
      3. starter_code: valid JS function signature.
      4. test_code: valid JS code that calls the function with multiple test cases.
         - It MUST print 'PASSED' to stdout if all assertions pass.
         - It MUST throw an error or print 'FAILED' if any assertion fails.
         - Example test_code structure:
           \`\`\`javascript
           try {
             if (solution(1, 2) !== 3) throw new Error("Test 1 failed");
             if (solution(-1, 1) !== 0) throw new Error("Test 2 failed");
             console.log("PASSED");
           } catch (e) {
             console.error(e.message);
           }
           \`\`\`
      `,
    });

    return { success: true, data: result.object };
  } catch (error: any) {
    console.error("Error generating challenge:", error);
    return { success: false, error: error.message || "Failed to generate challenge" };
  }
}
