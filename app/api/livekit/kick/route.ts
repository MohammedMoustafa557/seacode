import { RoomServiceClient } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    const body = await req.json();
    const { room, identity } = body;

    if (!room || !identity) {
        return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const httpUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;

    if (!apiKey || !apiSecret || !httpUrl) {
        return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
    }

    try {
        const roomService = new RoomServiceClient(httpUrl, apiKey, apiSecret);
        // دالة الطرد من السيرفر مباشرة
        await roomService.removeParticipant(room, identity);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error kicking participant:", error);
        return NextResponse.json({ error: "Failed to kick participant" }, { status: 500 });
    }
}