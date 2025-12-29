"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, CheckCircle, Award, Star, Loader2, LucideIcon } from "lucide-react";

interface Stats {
  coursesInProgress: number;
  lessonsCompleted: number;
  certificatesEarned: number;
  totalXp: number;
}

// تعريف واجهة العناصر
interface StatItem {
  title: string;
  value: number | undefined;
  Icon: LucideIcon;
  color: string;
}

export function StatsCards({ userId }: { userId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchStats = async () => {
      const [enrollmentsResult, completionsResult, profileResult] = await Promise.all([
        supabase.from("enrollments").select("status").eq("user_id", userId),

        // ✅ التعديل هنا: القراءة من جدول lesson_progress بدلاً من lesson_completions
        supabase
            .from("lesson_progress")
            .select("*", { count: "exact", head: true }) // نعد كل الصفوف
            .eq("user_id", userId),

        supabase.from("profiles").select("xp").eq("id", userId).maybeSingle(),
      ]);

      const enrollmentsData = enrollmentsResult.data || [];
      const profileData = profileResult.data;

      setStats({
        coursesInProgress: enrollmentsData.filter((e) => e.status === "active").length,
        certificatesEarned: enrollmentsData.filter((e) => e.status === "completed").length,
        lessonsCompleted: completionsResult.count || 0, // الآن سيظهر العدد الصحيح
        totalXp: profileData?.xp || 0,
      });
      setLoading(false);
    };

    fetchStats().catch((err) => {
      console.error("Error fetching stats:", err);
      setLoading(false);
    });
  }, [userId]);

  const statItems: StatItem[] = [
    {
      title: "Courses in Progress",
      value: stats?.coursesInProgress,
      Icon: BookOpen,
      color: "text-blue-600",
    },
    {
      title: "Lessons Completed",
      value: stats?.lessonsCompleted,
      Icon: CheckCircle,
      color: "text-green-600",
    },
    {
      title: "Certificates Earned",
      value: stats?.certificatesEarned,
      Icon: Award,
      color: "text-purple-600",
    },
    {
      title: "Total XP",
      value: stats?.totalXp,
      Icon: Star,
      color: "text-yellow-500"
    },
  ];

  return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statItems.map((item, index) => (
            <Card key={index} className="border-border/50 bg-card/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.title}
                </CardTitle>
                <item.Icon className={`h-4 w-4 ${item.color}`} />
              </CardHeader>
              <CardContent>
                {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                ) : (
                    <div className="text-2xl font-bold">{item.value ?? 0}</div>
                )}
              </CardContent>
            </Card>
        ))}
      </div>
  );
}