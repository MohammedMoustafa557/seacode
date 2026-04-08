import * as admin from 'firebase-admin';

if (!admin.apps.length) {
    try {
        // Check if required env variables are present to avoid build failure in local/CI environments
        if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                }),
            });
            console.log("✅ Firebase Admin Initialized");
        } else {
            console.warn("⚠️ Firebase Admin skipped: Missing environment variables.");
        }
        console.log("✅ Firebase Admin Initialized");
    } catch (error) {
        console.error("❌ Firebase Admin Init Error:", error);
    }
}

export const adminMessaging = admin.apps.length > 0 ? admin.messaging() : null as unknown as admin.messaging.Messaging;