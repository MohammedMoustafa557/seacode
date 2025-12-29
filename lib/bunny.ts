// lib/bunny.ts
"use server";

import crypto from "crypto";

/* دالة لإنشاء توقيع (Signature) لرفع الفيديوهات مباشرة لـ Bunny Stream
  عشان الطالب يرفع من المتصفح علطول من غير ما يضغط السيرفر بتاعنا
*/
export async function createStreamUploadSignature() {
    const libraryId = process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID;
    const apiKey = process.env.NEXT_PUBLIC_BUNNY_API_KEY_STREAM_ACCESS;

    if (!libraryId || !apiKey) {
        throw new Error("Bunny Stream configs missing");
    }

    // 1. Create a video placeholder via API first
    const url = `https://video.bunnycdn.com/library/${libraryId}/videos`;
    const options = {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            AccessKey: apiKey
        },
        body: JSON.stringify({ title: `Student Upload - ${new Date().toISOString()}` })
    };

    try {
        const response = await fetch(url, options);
        const data = await response.json();

        if (!data.guid) throw new Error("Failed to create video placeholder");

        // 2. Generate SHA256 Signature for Authorization
        const expirationTime = Math.floor(Date.now() / 1000) + 3600; // valid for 1 hour
        const signatureData = `${libraryId}${apiKey}${expirationTime}${data.guid}`;
        const signature = crypto.createHash('sha256').update(signatureData).digest('hex');

        return {
            videoId: data.guid,
            libraryId: libraryId,
            authorizationSignature: signature,
            expirationTime: expirationTime,
            uploadUrl: `https://video.bunnycdn.com/library/${libraryId}/videos/${data.guid}`
        };
    } catch (error) {
        console.error("Bunny Stream Error:", error);
        return null;
    }
}

/*
  دالة لرفع الصور (لو حابب نستخدمها كـ Server Action مباشر)
  الصور أخف، فممكن نرفعها من خلال السيرفر عادي أو Presigned برضه.
  للتبسيط دلوقتي، هنعمل Upload URL للصور.
*/
export async function getStorageUploadUrl(filename: string) {
    // Logic for Storage Zone upload (Simpler than Stream)
    // For now, we will handle image upload via Client-Side using a secure endpoint logic later.
    // This is a placeholder for the structure.
    return { success: true };
}