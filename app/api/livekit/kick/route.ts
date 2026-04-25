import { RoomServiceClient } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profile?.role !== "instructor" && profile?.role !== "admin") {
        return NextResponse.json({ error: "Forbidden: only instructors may remove participants" }, { status: 403 });
    }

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
        await roomService.removeParticipant(room, identity);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error kicking participant:", error);
        return NextResponse.json({ error: "Failed to kick participant" }, { status: 500 });
    }
}
