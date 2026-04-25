// /api/notifications/trigger-webhook.ts
// Pages-Router-style Supabase webhook handler for push notifications
import type { NextApiRequest, NextApiResponse } from "next";
import { adminMessaging } from "@/lib/firebase-admin";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const { record, table } = req.body;

    let title = "";
    let body = "";

    if (table === 'lessons') {
        title = "🚀 درس جديد نزل!";
        body = `تم إضافة درس: ${record.title}. ادخل شوفه دلوقتي!`;
    }
    else if (table === 'live_sessions') {
        title = "🔴 محاضرة لايف جديدة!";
        body = `جهز القهوة وكودك! عندنا محاضرة لايف بعنوان: ${record.title}، يوم ${record.date} الساعة ${record.time}.`;
    }

    if (title && adminMessaging) {
        await adminMessaging.send({
            notification: { title, body },
            topic: "all-users",
        });
    }

    return res.status(200).json({ success: true });
}
