import { NextResponse } from "next/server";

export async function POST(request: Request) {
    try {
        const { title } = await request.json();
        
        // 1. قراءة المفاتيح السرية من السيرفر (Backend)
        const managerKey = process.env.BUNNY_API_KEY_MANAGER;
        const libraryId = process.env.BUNNY_LIBRARY_ID;
        // المفتاح العام (STREAM ACCESS KEY) الذي يجب أن يستخدمه المتصفح
        const streamAccessKey = process.env.NEXT_PUBLIC_BUNNY_API_KEY_STREAM_ACCESS; 

        if (!managerKey || !libraryId || !streamAccessKey) {
            console.error("Missing Bunny Manager Key, Stream Access Key, or Library ID.");
            return NextResponse.json(
                { error: "Server Configuration Error: Check .env.local keys." },
                { status: 500 }
            );
        }

        // 2. إنشاء فيديو جديد (الحجز) - يستخدم المفتاح الأقوى
        const createResponse = await fetch(
            `https://video.bunnycdn.com/library/${libraryId}/videos`,
            {
                method: "POST",
                headers: {
                    "AccessKey": managerKey, // 🛑 المفتاح الأقوى (Manager Key)
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ title: title || "New Course Video" }),
            }
        );

        if (!createResponse.ok) {
            const errorBody = await createResponse.text();
            console.error("Bunny Create API Failed:", errorBody);
            return NextResponse.json(
                { error: `Bunny Create Failed: Check BUNNY_API_KEY_MANAGER permissions.` },
                { status: 500 }
            );
        }

        const videoData = await createResponse.json();
        const videoId = videoData.guid;

        // 3. إرسال رابط الرفع + المفتاح العام الخاص بالرفع إلى الواجهة الأمامية
        return NextResponse.json({
            videoId,
            libraryId,
            // 🛑 رابط الـ PUT Request الذي يجب أن يستخدمه المتصفح للرفع الفعلي
            uploadUrl: `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, 
            // 🛑 نرسل المفتاح الخاص بالرفع (Stream Access Key) للواجهة الأمامية
            uploadKey: streamAccessKey, 
        });

    } catch (error: any) {
        console.error("Internal API Error:", error.message);
        return NextResponse.json(
            { error: error.message || "Internal Server Error during Bunny Setup" },
            { status: 500 }
        );
    }
}