// /api/notifications/trigger-webhook.ts
export default async function handler(req, res) {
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

    // الكود اللي بيبعت لفيربيز (الميثود اللي عملناها قبل كدة)
    await sendGlobalNotification(title, body);

    return res.status(200).json({ success: true });
}