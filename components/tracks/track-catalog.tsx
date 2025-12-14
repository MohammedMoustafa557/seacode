"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Loader2 } from "lucide-react";
import { TrackCard } from "./track-card";

interface Track {
  id: string;
  title: string;
  description: string | null;
  course_count: number;
  courses_preview: string[] | null;
  enrollment_status: string | null;
  original_price?: number;
  discounted_price?: number;
}

export function TrackCatalog() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    // نحتاج للمستخدم للتحقق من حالة الاشتراك
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchTracks = async () => {
      setLoading(true);
      const { data, error } = await supabase.rpc("get_tracks_for_catalog", {
        p_user_id: user.id,
      });

      if (error) {
        console.error("Error fetching tracks:", error);
        setTracks([]);
      } else {
        setTracks(data || []);
      }
      setLoading(false);
    };

    fetchTracks();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <p className="text-center text-muted-foreground">
        الرجاء تسجيل الدخول لاستكشاف المسارات التعليمية والاشتراك بها.
      </p>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
      {!loading && tracks.length === 0 && (
        <p className="text-center text-muted-foreground col-span-full">
          لا توجد مسارات تعليمية متاحة في الوقت الحالي.
        </p>
      )}
    </div>
  );
}
