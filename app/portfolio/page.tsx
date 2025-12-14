import { createClient } from "@/utils/supabase/server"
import { AppShell } from "@/components/layout/app-shell"
import { PortfolioHeader } from "@/components/portfolio/portfolio-header"
import { ProjectGallery } from "@/components/portfolio/project-gallery"
import { BadgesSection } from "@/components/portfolio/badges-section"

export default async function PortfolioPage() {
  // 1. إضافة await هنا لأن الدالة أصبحت Async
  const supabase = await createClient()

  // 1. جلب بيانات المستخدم الحالية (نفترض أن المستخدم مسجل دخول)
const { data: { user } } = await supabase.auth.getUser()
  const userId = user?.id

  // جلب البروفايل
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  // جلب جميع البادجات المتاحة في النظام
  const { data: allBadges } = await supabase
    .from('badges')
    .select('*')

  // جلب البادجات التي حصل عليها المستخدم
  const { data: userBadges } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId)

  // معالجة البادجات لتحديد المكتسب منها
  // نحول قائمة بادجات المستخدم لـ Set لسرعة البحث
const earnedBadgeIds = new Set(userBadges?.map((ub: any) => ub.badge_id) || [])
  
  // نفس الشيء هنا للمتغير badge
  const processedBadges = allBadges?.map((badge: any) => ({
    ...badge,
    earned: earnedBadgeIds.has(badge.id)
  })) || []

  // جلب المشاريع
  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false }) // الأحدث أولاً

  return (
   <AppShell> 
      <div className="space-y-8">
        {profile && <PortfolioHeader profile={profile} />}
        <BadgesSection badges={processedBadges} />
        <ProjectGallery projects={projects || []} />
      </div>
    </AppShell>

  )
}