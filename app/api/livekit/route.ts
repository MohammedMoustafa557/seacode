import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const room = searchParams.get("room");
  const username = searchParams.get("username");
  const isInstructor = searchParams.get("isInstructor") === "true";

  if (!room) {
    return NextResponse.json(
      { error: 'Missing "room" query parameter' },
      { status: 400 }
    );
  }

  if (!username) {
    return NextResponse.json(
      { error: 'Missing "username" query parameter' },
      { status: 400 }
    );
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "LiveKit server environment variables are not configured." },
      { status: 500 }
    );
  }

  try {
    const at = new AccessToken(apiKey, apiSecret, {
      identity: username,
      name: username,
      ttl: "10h",
    });

    // Grant admin privileges to the instructor, and standard permissions to students
    if (isInstructor) {
      at.addGrant({
        room,
        roomJoin: true,
        roomAdmin: true,
        canPublish: true,
        canSubscribe: true,
      });
    } else {
      at.addGrant({
        room,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true,
      });
    }

    const token = await at.toJwt(); // This should return a string

    // --- CRITICAL DEBUGGING STEP ---
    // Log the token and its type on the server to see what's being generated.
    // This log will appear in your terminal, not the browser console.
    console.log(`--- LiveKit API Route Log ---`);
    console.log(`Generated Token: ${token}`);
    console.log(`Type of Token: ${typeof token}`);
    console.log(`-----------------------------`);

    return NextResponse.json({ token: token });
  } catch (error) {
    console.error("❌ Error generating LiveKit token:", error);
    return NextResponse.json(
      { error: "Server error while generating LiveKit token." },
      { status: 500 }
    );
  }
}
