"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, Star, Edit, Eye, Plus } from "lucide-react"

export function InstructorCourses({ instructorId }: { instructorId: string }) {
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCourses() {
      if (!instructorId) return
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('courses')
          .select('*')
          .eq('instructor_id', instructorId)
          .order('created_at', { ascending: false })
        
        if (error) throw error
        if (data) setCourses(data)
      } catch (error) {
        console.error("Error fetching courses:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchCourses()
  }, [instructorId])

  if (loading) {
    return (
      <Card className="bg-card border-border h-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground">My Courses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 p-3 rounded-lg bg-muted/30">
                <Skeleton className="h-20 w-32 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-foreground">My Courses</CardTitle>
        <Button size="sm" asChild>
          <Link href="/instructor/create-course">
            <Plus className="mr-2 h-4 w-4" />
            New Course
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {courses.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground mb-4">You haven't created any courses yet.</p>
            <Button variant="outline" asChild>
              <Link href="/instructor/create-course">Create Your First Course</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((course) => (
              <div key={course.id} className="flex flex-col sm:flex-row gap-4 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                {/* صورة الكورس */}
                <div className="relative h-20 w-full sm:w-32 rounded-lg overflow-hidden flex-shrink-0 bg-background">
                  <img 
                    src={course.thumbnail_url || "/placeholder-course.jpg"} 
                    alt={course.title} 
                    className="object-cover w-full h-full" 
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium text-foreground truncate pr-2" title={course.title}>
                        {course.title}
                    </h3>
                    <Badge variant={course.status === "published" ? "default" : "secondary"} className="text-xs capitalize shrink-0">
                      {course.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.total_students || 0} students
                    </span>
                    {course.rating > 0 && (
                      <span className="flex items-center gap-1 text-foreground">
                        <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                        {course.rating}
                      </span>
                    )}
                  </div>

                  {/* شريط التقدم (ممكن نستخدمه لحساب نسبة اكتمال المحتوى لو عندنا داتا) */}
                  {course.status === "published" && (
                    <div className="mt-2">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Sales Performance</span>
                        <span className="text-foreground">Good</span> 
                        {/* هنا ممكن نحط معادلة حقيقية بناءً على المبيعات */}
                      </div>
                      <Progress value={Math.min((course.total_students || 0) * 2, 100)} className="h-1.5" />
                    </div>
                  )}
                </div>

                {/* أزرار التحكم */}
                <div className="flex sm:flex-col gap-2 mt-2 sm:mt-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <Link href={`/courses`}> {/* زر للمعاينة */}
                        <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <Link href={`/instructor/edit/${course.id}`}>
                        <Edit className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}