"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { VideoPresets } from "livekit-client";
import {
  Loader2, AlertTriangle, UserPlus, Users, MessageSquare, LogOut, X, Ban
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toaster, toast } from "sonner";

// LiveKit Imports
import "@livekit/components-styles";
import {
  LiveKitRoom,
  LayoutContextProvider,
  GridLayout,
  ParticipantTile,
  RoomAudioRenderer,
  useTracks,
  useRoomContext,
  useParticipants,
  Chat,
  TrackToggle,
  useLocalParticipant
} from "@livekit/components-react";
import { Track, RoomEvent, RemoteParticipant, Participant } from "livekit-client";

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
  const router = useRouter();

  const [session, setSession] = useState<LiveSession | null>(null);
  const [livekitToken, setLivekitToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInstructor, setIsInstructor] = useState(false);

  // إعدادات التحذير عند الخروج من المتصفح
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // يظهر رسالة المتصفح الافتراضية
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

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

        const instructorCheck = sessionData.instructor_id === user.id;
        setIsInstructor(instructorCheck);

        if (!instructorCheck) {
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
        // استخدام encodeURIComponent لحل مشكلة الأسماء العربية
        const url = `/api/livekit?room=${sessionData.id}&username=${encodeURIComponent(username)}&isInstructor=${instructorCheck}`;

        const resp = await fetch(url);

        if (!isActive) return;
        if (!resp.ok) {
          throw new Error(`Connection Error: ${resp.status}`);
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

  if (!session || !livekitToken) return null;

  return (
      <AppShell>
        <Toaster position="top-center" richColors />

        {/* CSS Fixes for LiveKit */}
        <style jsx global>{`
          .lk-control-bar {
            background-color: hsl(var(--card)) !important;
            border: 1px solid hsl(var(--border)) !important;
            padding: 0.5rem !important;
            border-radius: 9999px !important; 
          }
          .lk-chat {
             background-color: hsl(var(--card)) !important;
             border-left: 1px solid hsl(var(--border));
          }
          .lk-chat-header, .lk-chat-entry {
             background-color: transparent !important;
          }
        `}</style>

        <div className="w-full h-[calc(100vh-var(--header-height))] bg-background flex flex-col overflow-hidden">
          <LiveKitRoom
              key={livekitToken}
              video={true}
              audio={true}
              token={livekitToken}
              connect={true}
              serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
              data-lk-theme="default"
              style={{ height: "100%", display: "flex", flexDirection: "column" }}
              onDisconnected={() => {
                toast.info("You left the meeting.");
                router.push(`/workspace`);
              }}
              // 👇 الإعدادات السحرية لتحسين الجودة وتخفيف الضغط على السيرفر 👇
              videoCaptureDefaults={{
                resolution: VideoPresets.h720.resolution, // تحديد الكاميرا بـ 720p كحد أقصى
              }}
              publishDefaults={{
                videoSimulcast: true, // بيعمل نسخ خفيفة من الفيديو للطلاب اللي نتهم ضعيف
                screenShareEncoding: {
                  maxBitrate: 1500000, // التركيز على جودة الصورة في مشاركة الشاشة للأكواد
                  maxFramerate: 15,    // تقليل الفريمات في الشير سكرين لأن الأكواد مش محتاجة حركة سريعة
                },
              }}
          >
            <RoomEvents isInstructor={isInstructor} />
            <MeetingInterface isInstructor={isInstructor} />
            <RoomAudioRenderer />
          </LiveKitRoom>
        </div>
      </AppShell>
  );
}

// ------------------------------------------------------------------
// واجهة الميتينج (فيديو + شريط جانبي + تحكم)
// ------------------------------------------------------------------
function MeetingInterface({ isInstructor }: { isInstructor: boolean }) {
  const [activeSidebar, setActiveSidebar] = useState<"chat" | "participants" | null>(null);

  const toggleSidebar = (view: "chat" | "participants") => {
    setActiveSidebar(prev => (prev === view ? null : view));
  };

  return (
      <LayoutContextProvider>
        <div className="flex flex-1 overflow-hidden relative">

          {/* منطقة الفيديو */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 p-2 overflow-hidden">
              <VideoGrid />
            </div>

            {/* شريط التحكم المخصص بالأسفل */}
            <div className="p-4 flex justify-center">
              <CustomControls
                  activeSidebar={activeSidebar}
                  onToggleSidebar={toggleSidebar}
              />
            </div>
          </div>

          {/* الشريط الجانبي (شات أو أعضاء) */}
          {activeSidebar && (
              <div className="w-80 bg-card border-l border-border flex flex-col h-full animate-in slide-in-from-right-10 duration-200">
                <div className="p-3 border-b flex justify-between items-center bg-muted/30">
                  <h3 className="font-semibold text-sm">
                    {activeSidebar === "chat" ? "Meeting Chat" : "Participants"}
                  </h3>
                  <button onClick={() => setActiveSidebar(null)} className="p-1 hover:bg-muted rounded">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {activeSidebar === "chat" ? (
                      <Chat style={{ height: '100%' }} />
                  ) : (
                      <ParticipantsList isInstructor={isInstructor} />
                  )}
                </div>
              </div>
          )}

        </div>
      </LayoutContextProvider>
  );
}

// ------------------------------------------------------------------
// شبكة الفيديو
// ------------------------------------------------------------------
function VideoGrid() {
  const tracks = useTracks(
      [
        { source: Track.Source.Camera, withPlaceholder: false },
        { source: Track.Source.ScreenShare, withPlaceholder: false },
      ],
      { onlySubscribed: false }
  );

  return (
      <GridLayout tracks={tracks} style={{ height: '100%' }}>
        <ParticipantTile />
      </GridLayout>
  );
}

// ------------------------------------------------------------------
// شريط التحكم المخصص (يحتوي زر الخروج المحمي)
// ------------------------------------------------------------------
function CustomControls({ activeSidebar, onToggleSidebar }: any) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();

  const handleDisconnect = () => {
    const confirmLeave = window.confirm("Are you sure you want to leave the class?");
    if (confirmLeave) {
      room.disconnect();
    }
  };

  return (
      <div className="flex items-center gap-2 bg-zinc-900/90 backdrop-blur p-2 rounded-full border border-white/10 shadow-xl">
        {/* أزرار التحكم الافتراضية (مايك وكاميرا) */}
        <TrackToggle source={Track.Source.Microphone} />
        <TrackToggle source={Track.Source.Camera} />
        <TrackToggle source={Track.Source.ScreenShare} />

        <div className="w-px h-6 bg-white/20 mx-1" />

        {/* زرار الشات */}
        <button
            onClick={() => onToggleSidebar("chat")}
            className={`p-3 rounded-full transition-colors ${activeSidebar === "chat" ? "bg-primary text-primary-foreground" : "hover:bg-white/10 text-white"}`}
            title="Chat"
        >
          <MessageSquare className="h-5 w-5" />
        </button>

        {/* زرار قائمة الأعضاء */}
        <button
            onClick={() => onToggleSidebar("participants")}
            className={`p-3 rounded-full transition-colors ${activeSidebar === "participants" ? "bg-primary text-primary-foreground" : "hover:bg-white/10 text-white"}`}
            title="Participants"
        >
          <Users className="h-5 w-5" />
        </button>

        <div className="w-px h-6 bg-white/20 mx-1" />

        {/* زرار الخروج التحذيري */}
        <button
            onClick={handleDisconnect}
            className="p-3 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
            title="Leave Meeting"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
  );
}

// ------------------------------------------------------------------
// قائمة الأعضاء (مع خاصية الطرد للانستركتور)
// ------------------------------------------------------------------
function ParticipantsList({ isInstructor }: { isInstructor: boolean }) {
  const participants = useParticipants();
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();

  const handleKick = async (p: Participant) => {
    if (!confirm(`Are you sure you want to remove ${p.identity}?`)) return;

    const toastId = toast.loading("Removing participant...");
    try {
      const response = await fetch("/api/livekit/kick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room: room.name,
          identity: p.identity,
        }),
      });

      if (!response.ok) throw new Error("Failed");
      toast.success(`Removed ${p.identity}`, { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove user", { id: toastId });
    }
  };

  return (
      <div className="flex flex-col gap-2 p-2">
        {participants.map((p) => {
          const isMe = p.sid === localParticipant.sid;
          return (
              <div key={p.sid} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className={`w-2 h-2 rounded-full ${p.isSpeaking ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
                  <span className="text-sm font-medium truncate max-w-[120px]">
                       {p.identity} {isMe && "(You)"}
                    </span>
                </div>

                {/* زر الطرد يظهر فقط للانستركتور، ولا يظهر لنفسه */}
                {isInstructor && !isMe && (
                    <button
                        onClick={() => handleKick(p)}
                        className="p-1.5 text-muted-foreground hover:text-red-500 hover:bg-red-100 rounded transition-all"
                        title="Kick Participant"
                    >
                      <Ban className="h-4 w-4" />
                    </button>
                )}
              </div>
          );
        })}
      </div>
  );
}

// ------------------------------------------------------------------
// مكون مراقبة الدخول (Notifications only)
// ------------------------------------------------------------------
function RoomEvents({ isInstructor }: { isInstructor: boolean }) {
  const room = useRoomContext();

  useEffect(() => {
    if (!isInstructor) return;

    const handleParticipantConnected = (participant: RemoteParticipant) => {
      toast.info(`${participant.identity} joined`, {
        description: "Student entered the room",
        icon: <UserPlus className="h-4 w-4 text-blue-500" />,
        duration: 5000,
      });
    };

    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
    return () => {
      room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
    };
  }, [room, isInstructor]);

  return null;
}