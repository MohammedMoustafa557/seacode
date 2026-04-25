import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
    try {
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
            return NextResponse.json({ error: "Forbidden: only instructors may upload videos" }, { status: 403 });
        }

        const { title } = await request.json();

        const managerKey = process.env.BUNNY_API_KEY_MANAGER;
        const libraryId = process.env.BUNNY_LIBRARY_ID;
        const streamAccessKey = process.env.NEXT_PUBLIC_BUNNY_API_KEY_STREAM_ACCESS;

        if (!managerKey || !libraryId || !streamAccessKey) {
            return NextResponse.json(
                { error: "Server Configuration Error: Check .env.local keys." },
                { status: 500 }
            );
        }

        const createResponse = await fetch(
            `https://video.bunnycdn.com/library/${libraryId}/videos`,
            {
                method: "POST",
                headers: {
                    "AccessKey": managerKey,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ title: title || "New Course Video" }),
            }
        );

        if (!createResponse.ok) {
            return NextResponse.json(
                { error: "Failed to create video slot. Check BUNNY_API_KEY_MANAGER permissions." },
                { status: 500 }
            );
        }

        const videoData = await createResponse.json();
        const videoId = videoData.guid;

        return NextResponse.json({
            videoId,
            libraryId,
            uploadUrl: `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`,
            uploadKey: streamAccessKey,
        });

    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Internal Server Error";
        console.error("Bunny create-video error:", message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
