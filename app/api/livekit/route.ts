import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const room = searchParams.get("room");
  const username = searchParams.get("username");
  // تحويل القيمة النصية "true" إلى قيمة منطقية boolean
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
      ttl: "10h", // مدة صلاحية التوكن 10 ساعات
    });

    // 👇 هنا السحر: تحديد الصلاحيات بناءً على نوع المستخدم
    at.addGrant({
      room,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      // هذه الصلاحية هي المسؤولة عن تفعيل زر الطرد (Remove)
      // لو انستركتور هتبقى true، لو طالب هتبقى false
      canRemoveParticipant: isInstructor,
    });

    const token = await at.toJwt();

    // --- LOGGING FOR DEBUGGING ---
    console.log(`--- LiveKit API Route Log ---`);
    console.log(`User: ${username} | Role: ${isInstructor ? "Instructor" : "Student"}`);
    console.log(`Generated Token: ${token.substring(0, 20)}...`);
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