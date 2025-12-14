"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, BookOpen, Star, TrendingUp, Video, MessageSquare } from "lucide-react"

// تعريف نوع الإحصائيات
interface StatsData {
  totalStudents: number
  activeCourses: number
  avgRating: string
  completionRate: string
  liveSessions: number
  pendingReviews: number
}

// يمكن استقبال الإحصائيات كـ Prop (اختياري) أو حسابها داخلياً
interface InstructorStatsProps {
  stats?: any // لضمان التوافق مع الكود القديم لو تم تمريرها
}

export function InstructorStats({ stats: initialStats }: InstructorStatsProps) {
  const { user } = useAuth()
  const [stats, setStats] = useState<StatsData>({
    totalStudents: 0,
    activeCourses: 0,
    avgRating: "0.0",
    completionRate: "0%",
    liveSessions: 0,
    pendingReviews: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboardStats() {
      if (!user) return

      try {
        setLoading(true)

        // 1. جلب كورسات المدرب
        const { data: courses, error: coursesError } = await supabase
          .from('courses')
          .select('id, status, rating, total_students')
          .eq('instructor_id', user.id)

        if (coursesError) throw coursesError

        const courseIds = courses.map(c => c.id)
        
        // 2. حساب إحصائيات الكورسات الأساسية
        const totalStudents = courses.reduce((acc, c) => acc + (c.total_students || 0), 0)
        const activeCourses = courses.filter(c => c.status === 'published').length
        const avgRating = courses.length > 0
          ? (courses.reduce((acc, c) => acc + (c.rating || 0), 0) / courses.length).toFixed(1)
          : "0.0"

        // 3. جلب الجلسات المباشرة (Live Sessions)
        const { count: sessionCount } = await supabase
          .from('live_sessions')
          .select('*', { count: 'exact', head: true })
          .eq('instructor_id', user.id)

        // 4. جلب المراجعات المعلقة (Submissions)
        // نحتاج نعرف عدد التسليمات المعلقة للكورسات الخاصة بهذا المدرب
        let pendingCount = 0
        let completedEnrollmentsCount = 0
        
        if (courseIds.length > 0) {
            // Pending Submissions
            const { count: pending } = await supabase
                .from('submissions')
                .select('*', { count: 'exact', head: true })
                .in('course_id', courseIds)
                .eq('status', 'pending')
            pendingCount = pending || 0

            // Completed Enrollments (لحساب نسبة الإكمال)
            const { count: completed } = await supabase
                .from('enrollments')
                .select('*', { count: 'exact', head: true })
                .in('course_id', courseIds)
                .eq('status', 'completed')
            completedEnrollmentsCount = completed || 0
        }

        // حساب نسبة الإكمال التقريبية
        const completionRateVal = totalStudents > 0 
            ? Math.round((completedEnrollmentsCount / totalStudents) * 100) 
            : 0

        setStats({
          totalStudents,
          activeCourses,
          avgRating,
          completionRate: `${completionRateVal}%`,
          liveSessions: sessionCount || 0,
          pendingReviews: pendingCount
        })

      } catch (error) {
        console.error("Error fetching instructor stats:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardStats()
  }, [user])

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-32 bg-muted/20" />
        ))}
      </div>
    )
  }

  const statItems = [
    { 
        label: "Total Students", 
        value: stats.totalStudents.toLocaleString(), 
        change: "Across all courses", 
        icon: Users,
        color: "text-blue-500",
        bg: "bg-blue-500/10"
    },
    {
      label: "Active Courses",
      value: stats.activeCourses.toString(),
      change: "Published courses",
      icon: BookOpen,
      color: "text-purple-500",
      bg: "bg-purple-500/10"
    },
    {
      label: "Avg. Rating",
      value: stats.avgRating,
      change: "Student feedback",
      icon: Star,
      color: "text-yellow-500",
      bg: "bg-yellow-500/10"
    },
    { 
        label: "Completion Rate", 
        value: stats.completionRate, 
        change: "Student progress", 
        icon: TrendingUp,
        color: "text-green-500",
        bg: "bg-green-500/10"
    },
    { 
        label: "Live Sessions", 
        value: stats.liveSessions.toString(), 
        change: "Upcoming streams", 
        icon: Video,
        color: "text-pink-500",
        bg: "bg-pink-500/10"
    },
    { 
        label: "Pending Reviews", 
        value: stats.pendingReviews.toString(), 
        change: "Need attention", 
        icon: MessageSquare,
        color: "text-orange-500",
        bg: "bg-orange-500/10"
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {statItems.map((stat) => (
        <Card key={stat.label} className="bg-card border-border hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
              <p className="text-[10px] text-muted-foreground mt-1 opacity-80">{stat.change}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}