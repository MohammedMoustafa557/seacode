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

// 🎯 استيراد البانر التسويقي للورش المجانية
import { DashboardEventBanner } from "@/components/events/dashboard-event-banner";

// ✅ استيراد الروبوت العائم
import { FloatingAITutor } from "@/components/dashboard/floating-ai-tutor";

export default async function DashboardPage() {
  const supabase = await createClient();

  // 1. جلب المستخدم
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 2. جلب البروفايل
  const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

  // 3. ✅ الحل هنا: دمج ذكي للبيانات عشان الصورة متضيعش
  // بنشوف الصورة في البروفايل الأول، لو مش موجودة بناخد اللي في user_metadata
  const safeAvatar = profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture;

  const userData = {
    ...user,      // بيانات الأوس (Auth)
    ...profile,   // بيانات البروفايل (ممكن تغطي على الأوس)

    // 👇 هنا بنجبره يستخدم الصورة الصح حتى لو البروفايل باعتها فاضية
    avatar_url: safeAvatar,

    // وبنعمل نفس الكلام للاسم بالمرة
    full_name: profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name
  };

  return (
      <AppShell user={userData}>
        <div className="space-y-6 relative">

          {/* 🎯 القنبلة التسويقية: بانر الورش المجانية (يظهر فقط لو في ورشة والطالب مش مسجل) */}
          <DashboardEventBanner />

          {/* نمرر userData المعدل والمضمون */}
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

        {/* الروبوت العائم */}
        <FloatingAITutor />

      </AppShell>
  );
}