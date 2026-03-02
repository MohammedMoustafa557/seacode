"use client"
import { useEffect } from 'react';
import { getToken } from 'firebase/messaging';
import { messaging } from '@/lib/firebase'; // الملف اللي عملناه الخطوة اللي فاتت
import { createClient } from "@/utils/supabase/client";

export function useFCM(userId: string) {
    useEffect(() => {
        const setupNotifications = async () => {
            try {
                if (!messaging || !userId) return;

                // 1. طلب الإذن من المتصفح
                const permission = await Notification.requestPermission();

                if (permission === 'granted') {
                    // 2. الحصول على الـ Token
                    const token = await getToken(messaging, {
                        vapidKey: 'BDOHoKX63KHHWd659Ef-uTgGMuZOYSRBsG7h3jOLRg0DlZralhLpbbC4h8yXuG8NAJAQemMb_sKQzDr8UvMrI00'
                    });

                    if (token) {
                        // 3. تخزينه في Supabase فوراً
                        const supabase = createClient();
                        await supabase
                            .from('profiles')
                            .update({ fcm_token: token })
                            .eq('id', userId);

                        console.log("✅ FCM Token updated in Supabase");
                    }
                }
            } catch (error) {
                console.error("❌ Error setting up FCM:", error);
            }
        };

        setupNotifications();
    }, [userId]);
}

