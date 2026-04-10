
"use client";

import { useState, useEffect, useRef } from "react";
import {
  Play,
  Volume2,
  Maximize,
  Settings,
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

export function VideoPlayer({ url, title, lessonId, onVideoEnd }: VideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoHasEnded, setVideoHasEnded] = useState(false);
  const [thumbnailError, setThumbnailError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Gamification States
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [xpClaimed, setXpClaimed] = useState(false);

  useEffect(() => {
    // Autoplay when a new valid URL is provided
    setIsPlaying(!!url);
    setVideoHasEnded(false);
    setThumbnailError(false);
    setLoadError(false);
    setXpClaimed(false); // Reset XP status for new video
    setReloadKey(0);
  }, [url]);

  // =========================
  // 🔥 دالة احتساب النقاط عند الانتهاء
  // =========================
  const handleVideoCompletion = async () => {
    setVideoHasEnded(true);

    // لو مفيش درس ID أو اليوزر مش مسجل أو أخد النقط قبل كده، نوقف
    if (!lessonId || !user || xpClaimed) {
      if (onVideoEnd) onVideoEnd();
      return;
    }

    try {
      // 1. استدعاء دالة الداتابيز
      const { data, error } = await supabase.rpc('complete_lesson', {
        p_lesson_id: lessonId
      });

      if (error) throw error;

      // 2. لو العملية نجحت ورجعت success: true
      if (data && data.success) {
        setXpClaimed(true);

        // تحديث الواجهة فوراً
        updateUser({ xp: (user.xp || 0) + 10 });

        // إشعار الاحتفال
        toast({
          title: "Lesson Completed! 🎉",
          description: (
              <div className="flex items-center gap-2 text-green-600 font-bold">
                <Sparkles className="h-4 w-4 fill-green-600" />
                <span>+10 XP Added to your profile</span>
              </div>
          ),
        });
      }
    } catch (error) {
      console.error("Error claiming XP:", error);
    }

    // استدعاء الدالة الأصلية لو موجودة (عشان ينتقل للدرس اللي بعده مثلاً)
    if (onVideoEnd) onVideoEnd();
  };

  // =========================
  // Bunny.net Player message handling
  // =========================
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://iframe.mediadelivery.net") return;

      if (typeof event.data === "object" && event.data.event) {
        const { event: eventName, value } = event.data;

        if (eventName === "error") {
          setLoadError(true);
          console.error(
              "[VideoPlayer] Received 'error' event from player:",
              value
          );
        }

        if (eventName === "ended") {
          handleVideoCompletion(); // 🔥 تم التعديل لاستدعاء دالة الـ XP
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [lessonId, user, xpClaimed, onVideoEnd]); // Added dependencies

  const handleReplay = () => {
    setVideoHasEnded(false);

    // For Bunny.net, use the Player API to seek to the beginning and play
    if (isBunny && iframeRef.current?.contentWindow) {
      const playerOrigin = "https://iframe.mediadelivery.net";
      iframeRef.current.contentWindow.postMessage(
          { event: "setCurrentTime", value: 0 },
          playerOrigin
      );
      iframeRef.current.contentWindow.postMessage(
          { event: "play" },
          playerOrigin
      );
    } else {
      // For other video types, falling back to re-rendering
      setIsPlaying(true);
    }
  };

  const handleReload = () => {
    setLoadError(false);
    setVideoHasEnded(false);
    // By changing the key, we force React to re-mount the iframe/video component
    // which effectively reloads the video source.
    setReloadKey((prev) => prev + 1);
  };

  // =========================
  // URL type detection
  // =========================
  const isBunny = url?.includes("mediadelivery.net");
  const isYoutube = url?.includes("youtube.com") || url?.includes("youtu.be");
  const isDirectVideo =
      !isBunny &&
      !isYoutube &&
      (url?.toLowerCase().endsWith(".mp4") ||
          url?.toLowerCase().endsWith(".webm"));

  const getYoutubeId = (url: string) => {
    const match = url.match(
        /^.*(youtu.be\/|v\/|u\/\w\/|embed\/watch\?v=|&v=)([^#&?]*).*/
    );
    return match && match[2].length === 11 ? match[2] : null;
  };
  const youtubeId = url ? getYoutubeId(url) : null;

  const getBunnyIds = (bunnyUrl: string) => {
    const match = bunnyUrl.match(
        /mediadelivery\.net\/embed\/([^/]+)\/([^/?#&]+)/
    );
    if (match && match[1] && match[2]) {
      return { libraryId: match[1], videoId: match[2] };
    }
    return null;
  };
  const bunnyIds = isBunny && url ? getBunnyIds(url) : null;

  const thumbnail =
      isYoutube && youtubeId
          ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
          : isBunny && bunnyIds
              ? `https://videos.videodelivery.net/${bunnyIds.videoId}/thumbnails/poster.jpg`
              : "/programming-tutorial-video-with-code-on-screen.jpg";

  if (!url) {
    return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-black/90 text-white border border-white/10 rounded-lg">
          <Play className="h-12 w-12 opacity-20 mb-4" />
          <p className="text-sm text-muted-foreground">
            Select a lesson to start watching
          </p>
        </div>
    );
  }

  const isEmbedLink = isBunny || isYoutube;

  return (
      <div
          className="relative w-full h-full bg-black overflow-hidden shadow-xl group select-none"
          onContextMenu={(e) => e.preventDefault()}
      >
        {isPlaying ? (
            <div className="absolute inset-0 w-full h-full">
              {isEmbedLink ? (
                  isBunny ? (
                      // =========================
                      // Bunny.net iframe with Player API
                      // =========================
                      <iframe
                          key={`bunny-iframe-${reloadKey}`}
                          ref={iframeRef}
                          src={(() => {
                            // Ensure the URL has the `api=true` parameter for the Player API to work
                            const videoUrl = new URL(url);
                            videoUrl.searchParams.set("api", "true");
                            videoUrl.searchParams.set("loop", "false"); // Explicitly disable looping
                            return videoUrl.toString();
                          })()}
                          className="h-full w-full border-0"
                          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                          allowFullScreen
                          title={title || "Lesson Video"}
                      />
                  ) : (
                      // YouTube embed
                      <iframe
                          key={`youtube-iframe-${reloadKey}`}
                          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                          className="h-full w-full border-0"
                          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                          allowFullScreen
                      />
                  )
              ) : isDirectVideo ? (
                  <video
                      key={`direct-video-${reloadKey}`}
                      src={url}
                      controls
                      autoPlay
                      controlsList="nodownload noremoteplayback"
                      onEnded={handleVideoCompletion} // 🔥 تم التعديل هنا
                      disablePictureInPicture
                      onError={() => setLoadError(true)}
                      className="h-full w-full object-contain"
                      onContextMenu={(e) => e.preventDefault()}
                  />
              ) : (
                  <div className="flex h-full flex-col items-center justify-center text-red-400 p-8 bg-gray-900">
                    <AlertCircle className="h-10 w-10 mb-3" />
                    <p className="text-sm text-center">
                      Video URL format is not recognized or is missing content. (Check
                      Bunny.net processing or Domain Security).
                    </p>
                  </div>
              )}

              {/* Video Load Error Overlay */}
              {loadError && !videoHasEnded && (
                  <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-black/80 p-4 text-center">
                    <AlertCircle className="h-8 w-8 text-red-500" />
                    <p className="font-semibold text-white">Video Failed to Load</p>
                    <p className="text-xs text-muted-foreground">
                      This is likely a server security issue. Please check the CORS
                      and Allowed Referrers settings on your video host.
                    </p>
                    <Button variant="secondary" onClick={handleReload} className="mt-4">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reload Video
                    </Button>
                  </div>
              )}

              {/* End of video overlay */}
              {videoHasEnded && (
                  <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                    <p className="text-2xl font-bold text-white flex items-center gap-2">
                      Lesson Complete!
                      {/* إظهار علامة التوثيق لو أخد النقط */}
                      {xpClaimed && <CheckCircle className="text-green-500 h-6 w-6" />}
                    </p>

                    <div className="flex gap-4">
                      <Button variant="outline" onClick={handleReplay}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Replay
                      </Button>
                      <Button
                          onClick={onVideoEnd}
                          className="bg-primary hover:bg-primary/90"
                      >
                        Next
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
              )}
            </div>
        ) : (
            <div
                className="absolute inset-0 flex items-center justify-center cursor-pointer"
                onClick={() => setIsPlaying(true)}
            >
              <div className="absolute inset-0">
                {isDirectVideo ? (
                    <video
                        key={url}
                        src={url}
                        muted
                        preload="metadata"
                        className="h-full w-full object-cover opacity-80 group-hover:opacity-60"
                        onContextMenu={(e) => e.preventDefault()}
                        onLoadedMetadata={(e) => (e.currentTarget.currentTime = 1)}
                    />
                ) : thumbnailError ? (
                    <video
                        src="/video-placeholder.mp4"
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="h-full w-full object-cover opacity-50"
                    />
                ) : (
                    <img
                        src={thumbnail}
                        alt="Course video thumbnail"
                        className="h-full w-full object-cover opacity-60 transition-opacity group-hover:opacity-40"
                        draggable={false}
                        onError={() => setThumbnailError(true)}
                    />
                )}
              </div>

              <button className="absolute flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 transition-all hover:scale-110 shadow-lg z-20">
                <Play
                    className="h-8 w-8 text-primary-foreground ml-1"
                    fill="currentColor"
                />
              </button>

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 z-20">
                <p className="text-white font-medium mb-3 line-clamp-1">
                  {title || "Lesson Video"}
                </p>
                <Slider
                    defaultValue={[0]}
                    max={100}
                    className="mb-3 pointer-events-none opacity-70"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/80">Click to play</span>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
