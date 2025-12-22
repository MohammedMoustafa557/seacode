"use client";

import { useState, useEffect, useRef } from "react";
import {
  Play,
  AlertCircle,
  RotateCcw,
  ArrowRight,
  Sparkles,
  CheckCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

/* =========================
   Types
========================= */
interface VideoPlayerProps {
  url?: string;
  title?: string;
  lessonId?: string;
  onVideoEnd?: () => void;
}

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
  const [xpClaimed, setXpClaimed] = useState(false);

  // ⏱️ Countdown
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<any>(null);

  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  /* =========================
     Reset when URL changes
  ========================= */
  useEffect(() => {
    setIsPlaying(!!url);
    setVideoHasEnded(false);
    setLoadError(false);
    setXpClaimed(false);
    setCountdown(null);
  }, [url]);

  /* =========================
     XP + completion
  ========================= */
  const handleVideoCompletion = async () => {
    setVideoHasEnded(true);
    setCountdown(5); // 🔥 start countdown

    if (lessonId && user && !xpClaimed) {
      try {
        const { data, error } = await supabase.rpc("complete_lesson", {
          p_lesson_id: lessonId,
        });

        if (!error && data?.success) {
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
    }
  };

  /* =========================
     Countdown logic
  ========================= */
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      onVideoEnd?.();
      return;
    }

    countdownRef.current = setTimeout(() => {
      setCountdown((c) => (c !== null ? c - 1 : c));
    }, 1000);

    return () => {
      if (countdownRef.current) clearTimeout(countdownRef.current);
    };
  }, [countdown, onVideoEnd]);

  const cancelAutoPlay = () => {
    setCountdown(null);
    if (countdownRef.current) clearTimeout(countdownRef.current);
  };

  const playNextNow = () => {
    cancelAutoPlay();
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
  }, [sourceType]);

  /* =========================
     HLS support
  ========================= */
  useEffect(() => {
    if (sourceType !== "hls" || !videoRef.current || !url) return;

    import("hls.js").then(({ default: Hls }) => {
      if (Hls.isSupported()) {
        hlsRef.current = new Hls();
        hlsRef.current.loadSource(url);
        hlsRef.current.attachMedia(videoRef.current);
      }
    });

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [url, sourceType]);

  const handleReload = () => {
    setLoadError(false);
    setVideoHasEnded(false);
    setReloadKey((k) => k + 1);
  };

  if (!url) return null;

  return (
      <div className="relative h-full w-full bg-black">
        {/* VIDEO */}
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
            </>
        )}

        {/* ERROR */}
        {loadError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <Button onClick={handleReload}>
                <RotateCcw className="mr-2 h-4 w-4" /> Reload
              </Button>
            </div>
        )}

        {/* END + COUNTDOWN */}
        {videoHasEnded && countdown !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white gap-4">
              <p className="text-2xl font-bold">
                Next lesson starts in {countdown}
              </p>

              <div className="flex gap-4">
                <Button onClick={playNextNow}>
                  Play Now <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={cancelAutoPlay}>
                  <X className="mr-2 h-4 w-4" /> Cancel
                </Button>
              </div>

              {xpClaimed && (
                  <div className="flex items-center gap-2 text-green-500">
                    <CheckCircle className="h-5 w-5" />
                    XP Added
                  </div>
              )}
            </div>
        )}
      </div>
  );
}
