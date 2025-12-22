"use client";

import { useState, useEffect, useRef } from "react";
import {
  Play,
  AlertCircle,
  RotateCcw,
  ArrowRight,
  Sparkles,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

interface VideoPlayerProps {
  url?: string;
  title?: string;
  lessonId?: string;
  onVideoEnd?: () => void;
}

/* =========================
   Source detection
========================= */
type VideoSourceType = "bunny" | "youtube" | "direct" | "hls" | "invalid";

const detectSourceType = (url?: string): VideoSourceType => {
  if (!url) return "invalid";
  if (url.includes("iframe.mediadelivery.net")) return "bunny";
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
  if (url.endsWith(".m3u8")) return "hls";
  if (url.endsWith(".mp4") || url.endsWith(".webm")) return "direct";
  return "invalid";
};

export function VideoPlayer({
                              url,
                              title,
                              lessonId,
                              onVideoEnd,
                            }: VideoPlayerProps) {
  const sourceType = detectSourceType(url);

  const [isPlaying, setIsPlaying] = useState(false);
  const [videoHasEnded, setVideoHasEnded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<any>(null);

  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [xpClaimed, setXpClaimed] = useState(false);

  /* =========================
     Reset on URL change
  ========================= */
  useEffect(() => {
    setIsPlaying(!!url);
    setVideoHasEnded(false);
    setLoadError(false);
    setXpClaimed(false);
  }, [url]);

  /* =========================
     XP on completion
  ========================= */
  const handleVideoCompletion = async () => {
    setVideoHasEnded(true);

    if (!lessonId || !user || xpClaimed) {
      onVideoEnd?.();
      return;
    }

    try {
      const { data, error } = await supabase.rpc("complete_lesson", {
        p_lesson_id: lessonId,
      });

      if (error) throw error;

      if (data?.success) {
        setXpClaimed(true);
        updateUser({ xp: (user.xp || 0) + 10 });

        toast({
          title: "Lesson Completed! 🎉",
          description: (
              <div className="flex items-center gap-2 text-green-600 font-bold">
                <Sparkles className="h-4 w-4 fill-green-600" />
                <span>+10 XP Added</span>
              </div>
          ),
        });
      }
    } catch (err) {
      console.error("XP error:", err);
    }

    onVideoEnd?.();
  };

  /* =========================
     Bunny iframe events
  ========================= */
  useEffect(() => {
    if (sourceType !== "bunny") return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://iframe.mediadelivery.net") return;

      if (event.data?.event === "ended") handleVideoCompletion();
      if (event.data?.event === "error") setLoadError(true);
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [sourceType, xpClaimed]);

  /* =========================
     HLS (m3u8) support
  ========================= */
  useEffect(() => {
    if (sourceType !== "hls" || !videoRef.current || !url) return;

    let destroyed = false;

    import("hls.js").then(({ default: Hls }) => {
      if (destroyed) return;

      if (Hls.isSupported()) {
        hlsRef.current = new Hls();
        hlsRef.current.loadSource(url);
        hlsRef.current.attachMedia(videoRef.current);
      } else if (
          videoRef.current.canPlayType("application/vnd.apple.mpegurl")
      ) {
        videoRef.current.src = url;
      }
    });

    return () => {
      destroyed = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [url, sourceType]);

  /* =========================
     Helpers
  ========================= */
  const handleReload = () => {
    setLoadError(false);
    setVideoHasEnded(false);
    setReloadKey((k) => k + 1);
  };

  /* =========================
     Render
  ========================= */
  if (!url) {
    return (
        <div className="flex h-full w-full items-center justify-center bg-black/90 text-white rounded-lg">
          <Play className="h-12 w-12 opacity-20" />
        </div>
    );
  }

  return (
      <div className="relative h-full w-full bg-black overflow-hidden">
        {/* ================= VIDEO ================= */}
        {isPlaying && (
            <>
              {sourceType === "bunny" && (
                  <iframe
                      key={reloadKey}
                      ref={iframeRef}
                      src={`${url}?api=true&loop=false`}
                      className="h-full w-full border-0"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                  />
              )}

              {sourceType === "youtube" && (
                  <iframe
                      key={reloadKey}
                      src={`https://www.youtube.com/embed/${url.split("v=")[1]}`}
                      className="h-full w-full border-0"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                  />
              )}

              {(sourceType === "direct" || sourceType === "hls") && (
                  <video
                      key={reloadKey}
                      ref={videoRef}
                      controls
                      autoPlay
                      onEnded={handleVideoCompletion}
                      onError={() => setLoadError(true)}
                      className="h-full w-full object-contain"
                  />
              )}

              {sourceType === "invalid" && (
                  <div className="flex h-full items-center justify-center text-red-400">
                    Unsupported video source
                  </div>
              )}
            </>
        )}

        {/* ================= ERROR ================= */}
        {loadError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-white font-semibold">Video failed to load</p>
              <Button onClick={handleReload} className="mt-4">
                <RotateCcw className="mr-2 h-4 w-4" /> Reload
              </Button>
            </div>
        )}

        {/* ================= END ================= */}
        {videoHasEnded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
              <p className="text-xl text-white font-bold flex items-center gap-2">
                Lesson Complete
                {xpClaimed && <CheckCircle className="text-green-500" />}
              </p>
              <Button onClick={onVideoEnd} className="mt-4">
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
        )}
      </div>
  );
}
