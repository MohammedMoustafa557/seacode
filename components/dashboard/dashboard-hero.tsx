"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";
import { Flame, Star } from "lucide-react";

interface Profile {
  xp: number;
  streak: number;
}

export function DashboardHero({ user }: { user: User }) {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!user) return;

    // 1. جلب البيانات الأولية
    const fetchProfile = async () => {
      const { data, error } = await supabase
          .from("profiles")
          .select("xp, streak")
          .eq("id", user.id)
          .maybeSingle();

      if (error) {
        console.error("Error fetching profile for hero:", error);
      } else {
        setProfile(data);
      }
    };

    void fetchProfile();

    // 2. تفعيل الاستماع (Realtime)
    // ✅ الحل الجذري: تحويل القناة إلى (any) يمنع TS من الاعتراض على تفاصيل الكتابة
    const channel = (supabase.channel("realtime-profile-changes") as any)
        .on(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "profiles",
              filter: `id=eq.${user.id}`,
            },
            (payload: any) => {
              if (payload.new) {
                setProfile(payload.new as Profile);
              }
            }
        )
        .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user]);

  return (
      <div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Welcome back,{" "}
              {user.user_metadata?.full_name?.split(" ")[0] || user.email}!
            </h1>
            <p className="text-muted-foreground">
              Ready to continue your learning journey? Let's do this!
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2" title="Day Streak">
              <Flame className="h-6 w-6 text-orange-500" />
              <p className="font-bold text-lg">{profile?.streak ?? 0}</p>
            </div>
            <div className="flex items-center gap-2" title="Experience Points">
              <Star className="h-6 w-6 text-yellow-400 fill-yellow-400" />
              <p className="font-bold text-lg animate-in fade-in zoom-in duration-300">
                {profile?.xp ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>
  );
}