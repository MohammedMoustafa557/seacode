import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

// Layout Components
import { AppShell } from "@/components/layout/app-shell";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RoadmapWidget } from "@/components/dashboard/roadmap-widget";
import { ActiveCourses } from "@/components/dashboard/active-courses";
import { Leaderboard } from "@/components/dashboard/leaderboard";
import { UpcomingLiveSessionCard } from "@/components/dashboard/upcoming-live-session-card";

export default async function DashboardPage() {
  // 1. بدلاً من useAuth، نستخدم Supabase Server Client
  const supabase = await createClient();

  // 2. التحقق من المستخدم
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 3. (اختياري) جلب البروفايل لو DashboardHero محتاج الاسم والصورة
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // دمج بيانات المستخدم مع البروفايل لتمريرها للـ Hero (لضمان وجود الاسم)
  const userData = { ...user, ...profile };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* تمرير البيانات للمكونات */}
        <DashboardHero user={userData as any} /> 
        
        <StatsCards userId={user.id} />
        
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <RoadmapWidget userId={user.id} />
            <ActiveCourses userId={user.id} />
          </div>
          <div className="space-y-6">
            <UpcomingLiveSessionCard />
            <Leaderboard />
          </div>
        </div>
      </div>
    </AppShell>
  );
}