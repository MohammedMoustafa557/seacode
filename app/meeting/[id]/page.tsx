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
        const { data: sessionData, error: sessionError } = await supabase
            .from("live_sessions")
            .select("id, title, course_id, instructor_id")
            .eq("id", id)
            .single();

        if (!isActive) return;
        if (sessionError || !sessionData) throw new Error("Session not found.");

        const isInstructor = sessionData.instructor_id === user.id;

        if (!isInstructor) {
          const { data: enrollment, error: enrollError } = await supabase
              .from("enrollments")
              .select("id")
              .eq("user_id", user.id)
              .eq("course_id", sessionData.course_id)
              .single();

          if (!isActive) return;
          if (enrollError || !enrollment) throw new Error("Access Denied.");
        }

        const username = user.user_metadata?.full_name || user.email || "Guest";
        const url = `/api/livekit?room=${sessionData.id}&username=${encodeURIComponent(username)}&isInstructor=${isInstructor}`;

        const resp = await fetch(url);

        if (!isActive) return;
        if (!resp.ok) throw new Error(`Connection Error: ${resp.status}`);

        const data = await resp.json();

        // هنا السحر! بنبعت البيانات للـ Global Context
        joinMeeting({
          id: sessionData.id,
          token: data.token,
          session: sessionData,
          isInstructor: isInstructor,
        });

      } catch (e: any) {
        if (!isActive) return;
        console.error(e);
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