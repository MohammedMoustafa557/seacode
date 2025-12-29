import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Clock, Users, Star, ArrowRight, Percent, PlayCircle, Info } from "lucide-react" // 👈 ضفت Info هنا
import { createClient } from "@/utils/supabase/server"

export async function CoursesSection() {
  const supabase = await createClient()

  // 1. جلب المستخدم الحالي
  const { data: { user } } = await supabase.auth.getUser()

  // 2. جلب الكورسات (المفعلة فقط)
  const { data: courses } = await supabase
      .from('courses')
      .select('*')
      .eq('status', 'published')
      .limit(4)

  // 3. جلب حالة اشتراك المستخدم
  let enrolledCourseIds = new Set()
  let enrollmentsMap: Record<string, any> = {}

  if (user && courses && courses.length > 0) {
    const { data: enrollments } = await supabase
        .from('enrollments')
        .select('course_id, progress, status')
        .eq('user_id', user.id)
        .in('course_id', courses.map(c => c.id))

    if (enrollments) {
      enrollments.forEach(e => {
        if (e.status === 'active' || e.status === 'completed') {
          enrolledCourseIds.add(e.course_id)
          enrollmentsMap[e.course_id] = e
        }
      })
    }
  }

  // دالة لحساب نسبة الخصم
  const getDiscountPercentage = (price: number, discountPrice: number) => {
    if (!price || !discountPrice || price <= discountPrice) return 0
    return Math.round(((price - discountPrice) / price) * 100)
  }

  return (
      <section id="courses" className="py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* Header */}
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2 className="text-base font-semibold text-primary">Popular Courses</h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Start Your Learning Journey
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/courses">
                View All Courses <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Courses Grid */}
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {courses?.map((course) => {
              const isEnrolled = enrolledCourseIds.has(course.id)
              const enrollment = enrollmentsMap[course.id]
              const discount = getDiscountPercentage(course.price, course.discount_price)

              return (
                  <Card key={course.id} className="group overflow-hidden transition-all hover:shadow-xl flex flex-col h-full">

                    {/* صورة الكورس */}
                    <div className="relative aspect-video overflow-hidden">
                      <Image
                          src={course.thumbnail_url || "/placeholder-course.jpg"}
                          alt={course.title}
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                      />
                      {/* البادجات */}
                      {isEnrolled ? (
                          <Badge className="absolute left-3 top-3 bg-green-500 hover:bg-green-600">Enrolled</Badge>
                      ) : discount > 0 ? (
                          <Badge variant="destructive" className="absolute right-3 top-3">{discount}% OFF</Badge>
                      ) : null}
                    </div>

                    {/* المحتوى */}
                    <CardContent className="p-4 flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary">{course.level || "All Levels"}</Badge>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto">
                          <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                          {course.rating || "5.0"}
                        </div>
                      </div>

                      <h3 className="line-clamp-1 font-semibold text-foreground">{course.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground mb-4">
                        {course.description}
                      </p>

                      {/* معلومات إضافية */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-auto">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" /> {course.duration || "10h"}
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" /> {course.total_students?.toLocaleString() || 0}
                        </div>
                      </div>

                      {/* شريط التقدم للمشتركين */}
                      {isEnrolled && (
                          <div className="mt-4 space-y-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-muted-foreground">Progress</span>
                              <span className="text-primary">{enrollment?.progress || 0}%</span>
                            </div>
                            <Progress value={enrollment?.progress || 0} className="h-2" />
                          </div>
                      )}
                    </CardContent>

                    {/* 3. الأزرار (التعديل الصحيح) */}
                    <CardFooter className="border-t p-4 pt-3">
                      {isEnrolled ? (
                          // ✅ حالة المشترك: يروح للمشغل (Classroom)
                          <Button asChild className="w-full gap-2">
                            <Link href={`/classroom/${course.id}`}>
                              <PlayCircle className="h-4 w-4" />
                              Continue Learning
                            </Link>
                          </Button>
                      ) : (
                          // 🔒 حالة غير المشترك
                          <div className="grid grid-cols-2 gap-2 w-full">

                            {/* زرار العرض - View */}
                            {/* ✅ لازم يروح لصفحة courses مش classroom */}
                            <Button variant="outline" asChild>
                              <Link href={`/courses/${course.id}`}>
                                <Info className="mr-2 h-4 w-4" />
                                View
                              </Link>
                            </Button>

                            {/* زرار الشراء - Enroll */}
                            {/* ✅ يروح لصفحة الدفع checkout */}
                            <Button asChild>
                              <Link href={`/checkout/${course.id}`}>
                                Enroll
                                <span className="ml-1 text-xs opacity-90 hidden xl:inline-block">
                                   - ${course.discount_price || course.price}
                                </span>
                              </Link>
                            </Button>
                          </div>
                      )}
                    </CardFooter>

                  </Card>
              )
            })}
          </div>
        </div>
      </section>
  )
}