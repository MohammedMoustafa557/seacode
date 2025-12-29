import { createClient } from "@/utils/supabase/server"
import { AppShell } from "@/components/layout/app-shell"
import { PortfolioHeader } from "@/components/portfolio/portfolio-header"
import { ProjectGallery } from "@/components/portfolio/project-gallery"
import { BadgesSection } from "@/components/portfolio/badges-section"
import { redirect } from "next/navigation"

export default async function PortfolioPage() {
  const supabase = await createClient()

  // 1. جلب بيانات المستخدم الحالية
  const { data: { user } } = await supabase.auth.getUser()

  // لو مفيش مستخدم، نوديه يسجل دخول (أمان)
  if (!user) {
    return redirect("/login")
  }

  const userId = user.id

  // 2. جلب البروفايل
  const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

  // 3. جلب جميع البادجات المتاحة
  const { data: allBadges } = await supabase
      .from('badges')
      .select('*')

  // 4. جلب البادجات التي حصل عليها المستخدم
  const { data: userBadges } = await supabase
      .from('user_badges')
      .select('badge_id')
      .eq('user_id', userId)

  // 5. معالجة البادجات
  const earnedBadgeIds = new Set(userBadges?.map((ub: any) => ub.badge_id) || [])

  const processedBadges = allBadges?.map((badge: any) => ({
    ...badge,
    earned: earnedBadgeIds.has(badge.id)
  })) || []

  // 6. جلب المشاريع
  const { data: projects } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

  // ✅✅✅ الحل هنا: تعريف المتغير المفقود ✅✅✅
  // بما أن هذه صفحة البورتفوليو الشخصية (Dashboard)، فالمالك هو المستخدم الحالي دائماً
  const isOwner = true;
  // أو لو عايز تتأكد زيادة: const isOwner = user.id === profile?.id;

  return (
      <AppShell>
        <div className="space-y-8">
          {/* ✅ تمرير isOwner للهيدر عشان زر التعديل يظهر */}
          {profile && <PortfolioHeader profile={profile} isOwner={isOwner} />}

          <BadgesSection badges={processedBadges} />

          {/* ✅ تمرير isOwner للجاليري عشان أزرار الحذف والإضافة تظهر */}
          <ProjectGallery projects={projects || []} isOwner={isOwner} />
        </div>
      </AppShell>
  )
}