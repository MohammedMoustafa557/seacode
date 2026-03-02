// lib/firebase.ts
import { initializeApp, getApps } from "firebase/app";
import { getMessaging, Messaging } from "firebase/messaging";

const firebaseConfig = {
    apiKey: "AIzaSyBjKs012kkMbPY4P21RHZJuPk5Q3Ukro5w",
    authDomain: "seacode-87132.firebaseapp.com",
    projectId: "seacode-87132",
    storageBucket: "seacode-87132.firebasestorage.app",
    messagingSenderId: "159711239564",
    appId: "1:159711239564:web:39d64cf3d827d85914caa9",
    measurementId: "G-D153LB6NS0"
};

// بنأكد إن Firebase ميتعملوش Initialize مرتين (مهم لـ Next.js)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// بنجهز الـ Messaging بس بنأكد إنه شغال في المتصفح (Client-side only)
export const messaging = typeof window !== "undefined" ? getMessaging(app) : null;

export default app;