// lib/bunny.ts
"use server";

import crypto from "crypto";

/**
 * Creates a direct-upload signature for Bunny Stream.
 * The client uses the returned credentials to upload video directly to Bunny,
 * bypassing our server for the heavy upload traffic.
 */
export async function createStreamUploadSignature() {
    const libraryId = process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID;
    const apiKey = process.env.NEXT_PUBLIC_BUNNY_API_KEY_STREAM_ACCESS;

    if (!libraryId || !apiKey) {
        throw new Error("Bunny Stream configs missing");
    }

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

        const expirationTime = Math.floor(Date.now() / 1000) + 3600;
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

/**
 * Generates a signed upload token for Bunny CDN Storage Zone uploads.
 * The token is an HMAC-SHA256 over "{path}:{expiresAt}" so our upload
 * proxy can verify it server-side without exposing the API key to clients.
 *
 * Flow:
 *  1. Client calls this server action → receives { uploadToken, uploadPath, expiresAt, cdnUrl }
 *  2. Client POSTs the file + token to /api/storage-upload
 *  3. /api/storage-upload verifies the token and proxies the PUT to Bunny
 */
export async function getStorageUploadUrl(filename: string): Promise<{
    uploadToken: string;
    uploadPath: string;
    expiresAt: number;
    cdnUrl: string;
}> {
    const storageZoneName = process.env.BUNNY_STORAGE_ZONE_NAME;
    const accessKey = process.env.BUNNY_STORAGE_ACCESS_KEY;
    const cdnBase = process.env.NEXT_PUBLIC_BUNNY_CDN_URL;

    if (!storageZoneName || !accessKey || !cdnBase) {
        throw new Error("Bunny Storage environment variables are not configured");
    }

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniquePath = `uploads/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
    const expiresAt = Date.now() + 30 * 60 * 1000; // 30-minute window

    const payload = `${uniquePath}:${expiresAt}`;
    const uploadToken = crypto
        .createHmac("sha256", accessKey)
        .update(payload)
        .digest("hex");

    return {
        uploadToken,
        uploadPath: uniquePath,
        expiresAt,
        cdnUrl: `${cdnBase}/${uniquePath}`,
    };
}
