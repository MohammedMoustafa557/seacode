"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Loader2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

// LiveKit Imports
import "@livekit/components-styles";
import {
  LiveKitRoom,
  LayoutContextProvider,
  GridLayout,
  ParticipantTile,
  RoomAudioRenderer,
  ControlBar,
  useTracks,
} from "@livekit/components-react";
import { Track } from "livekit-client";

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
    if (isAuthLoading || !user?.id || !id) return;
    if (livekitToken) return;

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

        const resp = await fetch(
            `/api/livekit?room=${sessionData.id}&username=${
                user.user_metadata?.full_name || user.email
            }&isInstructor=${isInstructor}`
        );

        if (!isActive) return;
        if (!resp.ok) {
          const errorBody = await resp.text();
          throw new Error(`Token Error: ${resp.status}`);
        }

        const data = await resp.json();
        setSession(sessionData);
        setLivekitToken(data.token);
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
  }, [id, user?.id, isAuthLoading, livekitToken]);

  if (loading || isAuthLoading) {
    return (
        <AppShell>
          <div className="flex h-[calc(100vh-var(--header-height))] flex-col items-center justify-center gap-4 bg-background">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground animate-pulse">Preparing Session...</p>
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

  if (!session || !livekitToken) {
    return null;
  }

  return (
      <AppShell>
        <style jsx global>{`
          [data-lk-theme="default"] {
            --lk-bg: transparent !important;
            --lk-control-bar-bg: hsl(var(--card)) !important;
            --lk-control-bar-border: hsl(var(--border)) !important;
            --lk-control-bar-hover-bg: hsl(var(--accent)) !important;
            --lk-participant-bg: hsl(var(--card)) !important;
            --lk-border-color: hsl(var(--border)) !important;
            --lk-accent-bg: hsl(var(--primary)) !important;
            --lk-text-muted: hsl(var(--muted-foreground)) !important;
            font-family: inherit !important;
          }

          .lk-control-bar {
            border: 1px solid var(--lk-control-bar-border);
            border-radius: 12px !important;
            margin-bottom: 10px;
            background-color: rgba(24, 24, 27, 0.8) !important;
            backdrop-filter: blur(10px);
          }

          .lk-video-conference {
            max-width: 100%;
            height: 100%;
          }

          .lk-participant-tile {
            border-radius: 12px !important;
            overflow: hidden;
            border: 1px solid hsl(var(--border) / 0.5);
          }
        `}</style>

        <div className="w-full h-[calc(100vh-var(--header-height))] bg-background p-2 md:p-3 flex flex-col">
          <div
              className="relative flex-1 w-full h-full overflow-hidden rounded-xl border border-border bg-zinc-950/50 shadow-inner ring-1 ring-white/5"
          >
            <LiveKitRoom
                key={livekitToken}
                video={true}
                audio={true}
                token={livekitToken}
                connect={true}
                serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
                data-lk-theme="default"
                style={{ height: "100%" }}
            >
              <CustomVideoConference />
              <RoomAudioRenderer />
            </LiveKitRoom>
          </div>
        </div>
      </AppShell>
  );
}

function CustomVideoConference() {
  const tracks = useTracks(
      [
        // ✅ تصحيح: جعل withPlaceholder = false لمنع خطأ "Element not part of the array"
        { source: Track.Source.Camera, withPlaceholder: false },
        { source: Track.Source.ScreenShare, withPlaceholder: false },
      ],
      { onlySubscribed: false }
  );

  return (
      <LayoutContextProvider>
        <div className="flex flex-col h-full w-full">
          <div className="flex-1 relative overflow-hidden p-2">
            <GridLayout
                tracks={tracks}
                style={{ height: '100%' }}
            >
              <ParticipantTile />
            </GridLayout>
          </div>

          {/* شريط التحكم */}
          <div className="flex justify-center p-2">
            <ControlBar variation="minimal" controls={{ chat: true, screenShare: true }} />
          </div>
        </div>
      </LayoutContextProvider>
  );
}