"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Loader2, AlertTriangle } from "lucide-react";

// LiveKit Imports
import "@livekit/components-styles";
import {
  LiveKitRoom,
  VideoConference,
  formatChatMessageLinks,
} from "@livekit/components-react";

interface LiveSession {
  id: string;
  title: string;
  course_id: string;
  instructor_id: string;
}

export default function MeetingPage() { // تأكد من اسم المكون كما في ملفك
  const params = useParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const id = params.id as string;

  const [session, setSession] = useState<LiveSession | null>(null);
  const [livekitToken, setLivekitToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading || !user?.id || !id) return;
    if (livekitToken) return;

    let isActive = true;

    const fetchAndVerifySession = async () => {
      setLoading(true);
      setError(null);

      try {
        // ... (نفس منطق الجلب والتحقق الخاص بك) ...
        const { data: sessionData, error: sessionError } = await supabase
            .from("live_sessions")
            .select("id, title, course_id, instructor_id")
            .eq("id", id)
            .single();

        if (!isActive) return;

        if (sessionError || !sessionData) {
          throw new Error("Session not found.");
        }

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

        // Fetch Token
        const resp = await fetch(
            `/api/livekit?room=${sessionData.id}&username=${
                user.user_metadata?.full_name || user.email
            }&isInstructor=${isInstructor}`
        );

        if (!isActive) return;
        if (!resp.ok) throw new Error("Failed to fetch token");

        const data = await resp.json();

        setSession(sessionData);
        setLivekitToken(data.token);

      } catch (e: any) {
        if (!isActive) return;
        console.error(e);
        setError(e.message || "Error connecting.");
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchAndVerifySession();

    return () => { isActive = false; };
  }, [id, user?.id, isAuthLoading, livekitToken]);

  // ---------------------------------------------------------
  // ✅ التصحيح: التعامل مع حالات التحميل والخطأ هنا مباشرة
  // بدلاً من استخدام دالة renderContent داخلية
  // ---------------------------------------------------------

  if (loading || isAuthLoading) {
    return (
        <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 bg-background">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Preparing Live Session...</p>
        </div>
    );
  }

  if (error) {
    return (
        <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 text-destructive bg-background">
          <div className="p-4 bg-destructive/10 rounded-full">
            <AlertTriangle className="h-10 w-10" />
          </div>
          <p className="text-center font-medium text-lg">{error}</p>
        </div>
    );
  }

  if (!session || !livekitToken) {
    return null;
  }

  // ✅ العرض النهائي مباشرة في الـ return الرئيسي
  return (
      <div className="w-full h-[calc(100vh-3.5rem)] bg-background p-2 md:p-4 lg:p-6 flex flex-col">
        <div
            className="relative flex-1 w-full overflow-hidden rounded-2xl border border-border bg-zinc-950 shadow-xl ring-1 ring-white/5"
            data-lk-theme="default"
        >
          <LiveKitRoom
              video={true}
              audio={true}
              token={livekitToken}
              serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
              data-lk-theme="default"
              style={{ height: "100%" }}
          >
            <VideoConference chatMessageFormatter={formatChatMessageLinks} />
          </LiveKitRoom>
        </div>
      </div>
  );
}