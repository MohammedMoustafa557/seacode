"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"

export function StudentProgress({ instructorId }: { instructorId: string }) {
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTopStudents() {
      if (!instructorId) return
      setLoading(true)
      try {
        // 1. نجيب الكورسات الخاصة بالمدرب الأول
        const { data: courses } = await supabase
          .from('courses')
          .select('id')
          .eq('instructor_id', instructorId)
        
        const courseIds = courses?.map(c => c.id) || []

        if (courseIds.length > 0) {
          // 2. نجيب الطلاب المسجلين في الكورسات دي، مرتبين حسب التقدم
          const { data } = await supabase
            .from('enrollments')
            .select(`
                progress,
                user:users(name, avatar_url),
                course:courses(title)
            `)
            .in('course_id', courseIds)
            .order('progress', { ascending: false })
            .limit(5)
          
          if (data) setStudents(data)
        }
      } catch (error) {
        console.error("Error loading students:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchTopStudents()
  }, [instructorId])

  const getInitials = (name: string) => {
    return name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "??"
  }

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground text-base">Top Students</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground text-base">Top Students</CardTitle>
      </CardHeader>
      <CardContent>
        {students.length === 0 ? (
            <p className="text-center text-muted-foreground py-4 text-sm">No student data available yet.</p>
        ) : (
            <div className="space-y-4">
            {students.map((item, index) => (
                <div key={index} className="space-y-2">
                <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                    <AvatarImage src={item.user?.avatar_url} />
                    <AvatarFallback className="text-xs text-primary bg-primary/10">
                        {getInitials(item.user?.name || "Student")}
                    </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.user?.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.course?.title}</p>
                    </div>
                    <span className="text-sm font-medium text-primary">{item.progress}%</span>
                </div>
                <Progress value={item.progress} className="h-1.5" />
                </div>
            ))}
            </div>
        )}
      </CardContent>
    </Card>
  )
}