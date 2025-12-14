"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, CheckCircle, Award, Star } from "lucide-react";

interface Stats {
  coursesInProgress: number;
  lessonsCompleted: number;
  certificatesEarned: number;
  totalXp: number;
}

export function StatsCards({ userId }: { userId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchStats = async () => {
      const [enrollments, completions, profile] = await Promise.all([
        supabase.from("enrollments").select("id, status").eq("user_id", userId),
        supabase
          .from("lesson_completions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase.from("profiles").select("xp").eq("id", userId).maybeSingle(),
      ]);

      setStats({
        coursesInProgress:
          enrollments.data?.filter((e) => e.status === "in_progress").length ||
          0,
        certificatesEarned:
          enrollments.data?.filter((e) => e.status === "completed").length || 0,
        lessonsCompleted: completions.count || 0,
        totalXp: profile.data?.xp || 0,
      });
      setLoading(false);
    };

    fetchStats().catch(console.error);
  }, [userId]);

  const statItems = [
    {
      title: "Courses in Progress",
      value: stats?.coursesInProgress,
      Icon: BookOpen,
    },
    {
      title: "Lessons Completed",
      value: stats?.lessonsCompleted,
      Icon: CheckCircle,
    },
    {
      title: "Certificates Earned",
      value: stats?.certificatesEarned,
      Icon: Award,
    },
    { title: "Total XP", value: stats?.totalXp, Icon: Star },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {statItems.map((item, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
            <item.Icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-1/2 animate-pulse rounded-md bg-muted"></div>
            ) : (
              <div className="text-2xl font-bold">{item.value ?? 0}</div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
