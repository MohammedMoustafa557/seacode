"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { useMeetingContext } from "@/contexts/meeting-context";
import { Loader2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

export default function MeetingPageLoader() {
  const params = useParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { activeMeeting, joinMeeting } = useMeetingContext();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // لو إحنا أصلاً جوه الميتنج ده، متعملش حاجة
    if (activeMeeting?.id === id) {
      setLoading(false);
      return;
    }

    if (isAuthLoading || !user?.id || !id) return;

    let isActive = true;

    const fetchAndVerifySession = async () => {
      setLoading(true);
      setError(null);

      try {
        let sessionData = null;
        let isEvent = false;

        // 🟢 1. الفحص الذكي: هل ده رابط ورشة مجانية ولا كورس مدفوع؟
        if (id.startsWith("event_")) {
          // لو بيبدأ بـ event_ يبقى ده 100% ورشة مجانية
          const { data: eventData, error: eventError } = await supabase
              .from("events")
              .select("id, title, instructor_id, livekit_room_id")
              .eq("livekit_room_id", id)
              .single();

          if (eventError || !eventData) throw new Error("Event session not found.");
          sessionData = eventData;
          isEvent = true;
        } else {
          // 🟢 2. لو مش بيبدأ بـ event_، هندور في جدول الكورسات الأول
          const { data: lsData, error: lsError } = await supabase
              .from("live_sessions")
              .select("id, title, course_id, instructor_id")
              .eq("id", id)
              .single();

          if (lsError || !lsData) {
            // محاولة أخيرة: يمكن تكون ورشة بس مبعوته بالـ ID المباشر
            const { data: fallbackEvent, error: fallbackError } = await supabase
                .from("events")
                .select("id, title, instructor_id, livekit_room_id")
                .eq("id", id)
                .single();

            if (fallbackError || !fallbackEvent) throw new Error("Session not found.");
            sessionData = fallbackEvent;
            isEvent = true;
          } else {
            sessionData = lsData;
          }
        }

        if (!isActive) return;

        const isInstructor = sessionData.instructor_id === user.id;

        // 🟢 3. التحقق من الصلاحيات (للكورسات أو الورش)
        if (!isInstructor) {
          if (isEvent) {
            // لو ورشة: نتأكد إن الطالب سجل فيها
            const { data: reg, error: regError } = await supabase
                .from("event_registrations")
                .select("id")
                .eq("event_id", sessionData.id)
                .eq("user_id", user.id)
                .single();

            if (!isActive) return;
            if (regError || !reg) throw new Error("Access Denied: You must register for this event first.");
          } else {
            // لو كورس: نتأكد إن الطالب مشترك
            const { data: enrollment, error: enrollError } = await supabase
                .from("enrollments")
                .select("id")
                .eq("user_id", user.id)
                .eq("course_id", (sessionData as { course_id?: string }).course_id ?? "")
                .single();

            if (!isActive) return;
            if (enrollError || !enrollment) throw new Error("Access Denied: Not enrolled in this course.");
          }
        }

        // 🟢 4. جلب التوكن الخاص بـ LiveKit
        const username = (user.user_metadata as Record<string, string> | null)?.full_name || user.email || "Guest";
        // بنستخدم الـ id اللي جاي من الرابط لأنه هو اسم الغرفة الفعلي في LiveKit
        const roomName = isEvent ? id : sessionData.id;
        const url = `/api/livekit?room=${roomName}&username=${encodeURIComponent(username)}&isInstructor=${isInstructor}`;

        const resp = await fetch(url);

        if (!isActive) return;
        if (!resp.ok) throw new Error(`Connection Error: ${resp.status}`);

        const data = await resp.json();

        // هنا السحر! بنبعت البيانات للـ Global Context
        joinMeeting({
          id: roomName, // بنمرر الـ ID الصح
          token: data.token,
          session: sessionData,
          isInstructor: isInstructor,
        });

      } catch (e: any) {
        if (!isActive) return;
        console.error("Meeting setup error:", e);
        setError(e.message || "Connection failed.");
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchAndVerifySession();
    return () => { isActive = false; };
  }, [id, user?.id, isAuthLoading, activeMeeting?.id]);

  if (loading || isAuthLoading) {
    return (
        <AppShell>
          <div className="flex h-[calc(100vh-var(--header-height))] flex-col items-center justify-center gap-4 bg-background">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground animate-pulse">Entering Class...</p>
          </div>
        </AppShell>
    );
  }

  if (error) {
    return (
        <AppShell>
          <div className="flex h-[calc(100vh-var(--header-height))] flex-col items-center justify-center gap-4 text-destructive bg-background">
            <div className="p-4 bg-destructive/10 rounded-full">
              <AlertTriangle className="h-10 w-10" />
            </div>
            <p className="text-center font-medium text-lg">{error}</p>
          </div>
        </AppShell>
    );
  }

  // الصفحة نفسها مش هترندر الميتنج، الـ GlobalWrapper هو اللي هيظهر فوقها
  return (
      <AppShell>
        <div className="hidden">Meeting is active globally</div>
      </AppShell>
  );
}