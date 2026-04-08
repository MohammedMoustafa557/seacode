import { AppShell } from "@/components/layout/app-shell"
import { CourseHeader } from "@/components/courses/course-header"
import { CourseCurriculum } from "@/components/courses/course-curriculum"
import { CourseInstructor } from "@/components/courses/course-instructor"
import { CourseProgress } from "@/components/courses/course-progress"
import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Lock, PlayCircle, CreditCard, CheckCircle } from "lucide-react"

// --- Types ---
interface LessonView {
  id: string
  module_id: string
  title: string
  duration: number
  is_free: boolean
  sort_order: number
}

interface Module {
  id: string
  title: string
  sort_order: number
}

// --- Helper Functions ---
function formatTotalDuration(totalMinutes: number): string {
  if (!totalMinutes) return "0m"
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}

interface CoursePageProps {
  params: Promise<{ id: string }>
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { id } = await params

  // Debugging
  console.log("--- Debugging Course Page ---");
  console.log("Course ID:", id);

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // 1. جلب بيانات الكورس
  // ✅ التعديل: استخدام maybeSingle لمنع الانهيار إذا كان الـ ID غير موجود
  const { data: course, error } = await supabase
      .from('courses')
      .select(`
      *,
      instructor: profiles (full_name, avatar_url, role, bio),
      modules (
        id, 
        title, 
        sort_order
      )
    `)
      .eq('id', id)
      .maybeSingle()

  if (error || !course) {
    // ✅ التعديل: طباعة تفاصيل الخطأ بدقة لتسهيل التتبع في الـ Console
    console.error("Database Fetch Error Details:", error?.message || error)
    return notFound()
  }

  // 2. جلب الدروس من الـ View الآمن
  const moduleIds = course.modules?.map((m: any) => m.id) || []
  let publicLessonsRaw: any[] = []

  // ✅ التعديل: حماية الاستعلام من الانهيار إذا كان الكورس لا يحتوي على وحدات (Modules)
  if (moduleIds.length > 0) {
    const { data, error: lessonsError } = await supabase
        .from('public_lesson_details')
        .select('*')
        .in('module_id', moduleIds)
        .order('sort_order', { ascending: true })

    if (lessonsError) {
      console.error("Lessons Fetch Error:", lessonsError.message)
    } else {
      publicLessonsRaw = data || []
    }
  }

  const publicLessons = (publicLessonsRaw || []) as LessonView[]

  // 3. التحقق من حالة الاشتراك
  let isEnrolled = false
  let completedLessonIds = new Set<string>()
  let progress = 0

  if (user) {
    const { data: enrollment } = await supabase
        .from('enrollments')
        .select('status, progress')
        .eq('course_id', id)
        .eq('user_id', user.id)
        .maybeSingle()

    if (enrollment?.status === 'active' || enrollment?.status === 'completed') {
      isEnrolled = true
      progress = enrollment.progress || 0

      const { data: completions } = await supabase
          .from('lesson_completions')
          .select('lesson_id')
          .eq('user_id', user.id)
          .eq('course_id', id)

      completions?.forEach(c => completedLessonIds.add(c.lesson_id))
    }
  }

  // 4. معالجة البيانات
  const sortedModules = course.modules?.sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0)) || []

  let totalLessonsCount = 0
  let totalDurationMinutes = 0

  const formattedModules = sortedModules.map((mod: Module) => {
    const modLessons = publicLessons
        .filter(l => l.module_id === mod.id)
        .sort((a, b) => a.sort_order - b.sort_order)

    totalLessonsCount += modLessons.length
    modLessons.forEach(l => totalDurationMinutes += (l.duration || 0))

    return {
      title: mod.title,
      lessons: modLessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        duration: `${lesson.duration || 0} min`,
        type: "video",
        isFree: lesson.is_free,
        completed: completedLessonIds.has(lesson.id),
        isLocked: !lesson.is_free && !isEnrolled
      }))
    }
  })

  // تحديد أول درس
  const firstLessonId = formattedModules[0]?.lessons[0]?.id;

  const courseData = {
    id: course.id,
    title: course.title,
    description: course.description,
    image: course.thumbnail_url || "/placeholder-course.jpg",
    duration: formatTotalDuration(totalDurationMinutes),
    lessons: totalLessonsCount,
    students: course.total_students || 0,
    level: course.level || "Beginner",
    rating: course.rating || 5.0,
    progress: progress,
  }

  const instructorData = course.instructor ? {
    name: course.instructor.full_name || "Instructor",
    avatar: course.instructor.avatar_url || "",
    role: course.instructor.role || "Instructor",
    bio: course.instructor.bio || "",
  } : {
    name: "SeaCode Team",
    avatar: "",
    role: "Support",
    bio: ""
  }

  return (
      <AppShell>
        <div className="space-y-6 container mx-auto p-4 md:p-6">
          <CourseHeader course={courseData} />

          <div className="grid gap-8 lg:grid-cols-3">

            {/* العمود اليمين: المنهج */}
            <div className="lg:col-span-2 space-y-6">

              {/* ✅ هنا التعديل: استخدمنا bg-card و border-border */}
              <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                <div className="p-6 border-b border-border bg-muted/20">
                  <h2 className="text-xl font-bold text-card-foreground">Course Curriculum</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {totalLessonsCount} lessons • {courseData.duration} total length
                  </p>
                </div>
                <CourseCurriculum modules={formattedModules} />
              </div>
            </div>

            {/* العمود اليسار: الأكشن */}
            <div className="space-y-6 h-fit sticky top-20">

              {/* ✅ هنا التعديل: bg-card بدلاً من bg-white */}
              <div className="p-6 bg-card border border-border rounded-xl shadow-lg text-center space-y-4">
                {isEnrolled ? (
                    // ✅ حالة المشترك
                    <>
                      <div className="bg-green-500/10 text-green-600 p-3 rounded-full w-fit mx-auto ring-1 ring-green-500/20">
                        <CheckCircle className="w-8 h-8" />
                      </div>
                      <h3 className="font-bold text-lg text-card-foreground">You're Enrolled!</h3>
                      <p className="text-muted-foreground text-sm">
                        Ready to continue your learning journey?
                      </p>

                      <CourseProgress course={courseData} />

                      <Button className="w-full text-lg py-6 font-bold mt-2" size="lg" asChild>
                        {/* ✅ التعديل: حماية الرابط من التوجيه الخاطئ إذا لم يكن هناك دروس */}
                        <Link href={firstLessonId ? `/classroom/${firstLessonId}` : "#"}>
                          Continue Learning <PlayCircle className="ml-2 w-5 h-5" />
                        </Link>
                      </Button>
                    </>
                ) : (
                    // 🔒 حالة الزائر
                    <>
                      <div className="bg-primary/10 text-primary p-3 rounded-full w-fit mx-auto ring-1 ring-primary/20">
                        <CreditCard className="w-8 h-8" />
                      </div>
                      <h3 className="font-bold text-lg text-card-foreground">Get Full Access</h3>
                      <p className="text-muted-foreground text-sm">
                        Unlock {totalLessonsCount} lessons, source codes, and earn your certificate.
                      </p>

                      <Button className="w-full text-lg py-6 font-bold shadow-md hover:shadow-lg transition-all" size="lg" asChild>
                        <Link href={`/checkout/${id}`}>
                          Enroll Now
                        </Link>
                      </Button>

                      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Lock className="w-3 h-3" />
                        <span>30-day money-back guarantee</span>
                      </div>
                    </>
                )}
              </div>

              <CourseInstructor instructor={instructorData} />
            </div>
          </div>
        </div>
      </AppShell>
  )
}