import { NextResponse } from "next/server";

// Piston API endpoint for code execution
const PISTON_API_URL = "https://emkc.org/api/v2/piston/execute";

export async function POST(request: Request) {
  try {
    const { language, version, code } = await request.json();

    if (!language || !version || code === undefined) {
      return NextResponse.json(
        { error: "Missing language, version, or code" },
        { status: 400 }
      );
    }

    const response = await fetch(PISTON_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        language: language,
        version: version,
        files: [
          {
            content: code,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Piston API error:", errorText);
      return NextResponse.json(
        { error: `Piston API failed with status: ${response.status}` },
        { status: 500 }
      );
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in /api/run-code:", error);
    return NextResponse.json(
      { error: "An internal server error occurred" },
      { status: 500 }
    );
  }
}

