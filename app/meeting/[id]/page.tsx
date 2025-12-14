"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Loader2, AlertTriangle, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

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

export default function MeetingPage() {
  const params = useParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const id = params.id as string;

  const [session, setSession] = useState<LiveSession | null>(null);
  const [livekitToken, setLivekitToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading || !user || !id) return;

    const fetchAndVerifySession = async () => {
      setLoading(true);
      setError(null);

      // 1. Fetch the session details
      const { data: sessionData, error: sessionError } = await supabase
        .from("live_sessions")
        .select("id, title, course_id, instructor_id")
        .eq("id", id)
        .single();

      if (sessionError || !sessionData) {
        setError("Session not found or an error occurred.");
        setLoading(false);
        return;
      }

      // 2. Verify user is either the instructor or an enrolled student
      const isInstructor = sessionData.instructor_id === user.id;

      if (!isInstructor) {
        const { data: enrollment, error: enrollError } = await supabase
          .from("enrollments")
          .select("id")
          .eq("user_id", user.id)
          .eq("course_id", sessionData.course_id)
          .single();

        if (enrollError || !enrollment) {
          setError(
            "Access Denied. You are not authorized to join this session."
          );
          setLoading(false);
          return;
        }
      }

      // 3. If all checks pass, set the session
      setSession(sessionData);

      // 4. Fetch LiveKit token from our new API route
      try {
        const resp = await fetch(
          `/api/livekit?room=${sessionData.id}&username=${
            user.user_metadata?.full_name || user.email
          }&isInstructor=${isInstructor}`
        );
        if (!resp.ok) {
          const errorBody = await resp.text();
          throw new Error(
            `Failed to fetch LiveKit token: ${resp.status} ${resp.statusText}. Server response: ${errorBody}`
          );
        }
        const data = await resp.json();
        setLivekitToken(data.token);
      } catch (e: any) {
        console.error(e);
        setError(`Could not connect to the live session. ${e.message}`);
      }

      setLoading(false);
    };

    fetchAndVerifySession();
  }, [id, user, isAuthLoading]);

  const renderContent = () => {
    if (loading || isAuthLoading) {
      return (
        <div className="flex flex-col items-center justify-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Preparing Live Session...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 text-destructive">
          <AlertTriangle className="h-8 w-8" />
          <p className="text-center">{error}</p>
        </div>
      );
    }

    if (!session || !livekitToken) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 text-destructive">
          <AlertTriangle className="h-8 w-8" />
          <p>Could not load session details. Please try again.</p>
        </div>
      );
    }

    return (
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
    );
  };

  return (
    <AppShell>
      <div className="h-[calc(100vh-var(--header-height))] w-full">
        {renderContent()}
      </div>
    </AppShell>
  );
}
