// app/api/notifications/manual-event/route.ts
import { adminMessaging } from "@/lib/firebase-admin";
import { createClient } from '@/utils/supabase/server'; // أو الطريقة اللي بنجيب بيها السيرفر كلينت
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const cookieStore = await cookies();
        const { title, description, imageUrl, targetGroup, eventTime } = await req.json();

        // 1. هنا نتحقق من الأدمن (اختياري لو عايز تأمنه أكتر بالسيرفر)

        // 2. إعداد الرسالة
        const message = {
            notification: {
                title,
                body: description,
                image: imageUrl,
            },
            topic: targetGroup || 'all',
            data: {
                time: eventTime || new Date().toISOString(),
                type: "event"
            }
        };

        const response = await adminMessaging.send(message);
        return NextResponse.json({ success: true, messageId: response });

    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}