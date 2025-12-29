"use client";
import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";
import { differenceInMinutes } from "date-fns";

export function GlobalWatcher({ userId }: { userId: string }) {
    const { toast } = useToast();
    // ملف صوت (حطه في مجلد public/sounds/notification.mp3)
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        audioRef.current = new Audio("/sounds/notification.mp3");
    }, []);

    const playSound = () => {
        audioRef.current?.play().catch(() => console.log("Audio play blocked"));
    };

    useEffect(() => {
        if (!userId) return;

        // 1. Motivational Check (تحفيز عند الدخول)
        const checkMotivation = async () => {
            const lastLoginStr = localStorage.getItem("last_visit");
            const now = new Date();

            if (lastLoginStr) {
                const lastLogin = new Date(lastLoginStr);
                const diffHours = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60);

                // لو غاب أكثر من 24 ساعة
                if (diffHours > 24) {
                    toast({
                        title: "Welcome Back, Champion! 🚀",
                        description: "Consistency is key. Ready to crush some code today?",
                        duration: 6000,
                    });
                }
            }
            localStorage.setItem("last_visit", now.toISOString());
        };
        checkMotivation();

        // 2. Watcher Loop (كل دقيقة)
        const interval = setInterval(async () => {
            const now = new Date();

            // A. فحص التاسكات (Tasks Reminder)
            const { data: tasks } = await supabase
                .from("user_tasks")
                .select("*")
                .eq("user_id", userId)
                .eq("is_completed", false)
                .lt("due_at", now.toISOString()); // هات اللي وقته جه أو عدى

            if (tasks && tasks.length > 0) {
                tasks.forEach(async (task) => {
                    // عشان منكررش التنبيه، ممكن نحدث وقته أو نعمله Flag
                    // هنا للتسهيل هنعرض التنبيه بس
                    playSound();
                    toast({ title: "Task Reminder 🔔", description: task.title });

                    // تحديث وقت المهمة عشان ميزنش تاني (نخليه null مثلاً)
                    await supabase.from("user_tasks").update({ due_at: null }).eq("id", task.id);
                });
            }

            // B. فحص المحاضرات (Live Session - 10 Mins Before)
            const tenMinsFromNow = new Date(now.getTime() + 10 * 60000);
            const { data: sessions } = await supabase
                .from("live_sessions")
                .select("title, start_time")
                .gt("start_time", now.toISOString())
                .lt("start_time", tenMinsFromNow.toISOString());

            if (sessions && sessions.length > 0) {
                // نستخدم LocalStorage عشان منكررش التنبيه لنفس المحاضرة
                const notifiedKey = `notified_session_${sessions[0].title}`;
                if (!localStorage.getItem(notifiedKey)) {
                    playSound();
                    toast({
                        title: "Live Session Starting Soon! 🎥",
                        description: `Get ready! "${sessions[0].title}" starts in less than 10 minutes.`,
                        variant: "default"
                    });
                    localStorage.setItem(notifiedKey, "true");
                }
            }

        }, 60000); // كل 60 ثانية

        return () => clearInterval(interval);
    }, [userId]);

    return null; // مكون خفي
}