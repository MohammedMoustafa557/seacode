"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { CheckCircle, Clock, Eye } from "lucide-react"

export function RecentSubmissions({ instructorId }: { instructorId: string }) {
  const [submissions, setSubmissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSubmissions() {
      if (!instructorId) return
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('submissions')
          .select(`
              id, title, status, submitted_at, grade,
              user:profiles(full_name, avatar_url),
              course:courses(title)
          `)
          // لو عايز تجيب بس التسليمات الخاصة بكورسات هذا المدرب (اختياري بس أفضل)
          // .eq('course.instructor_id', instructorId) 
          .order('submitted_at', { ascending: false })
          .limit(5)
        
        if (data) setSubmissions(data)
        if (error) console.error("Error query:", error)
          
      } catch (error) {
        console.error("Error loading submissions:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSubmissions()
  }, [instructorId])

  const getInitials = (name: string) => {
    return (name || "Student")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)

    if (hours < 1) return "Just now"
    if (hours < 24) return `${hours} hours ago`
    if (days === 1) return "Yesterday"
    return `${days} days ago`
  }

  const pendingCount = submissions.filter((s) => s.status === "pending").length

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground">Recent Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-foreground">Recent Submissions</CardTitle>
        {pendingCount > 0 && (
          <Badge variant="secondary" className="text-xs">
            <Clock className="mr-1 h-3 w-3" />
            {pendingCount} pending
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">No submissions yet</p>
        ) : (
          <div className="space-y-3">
            {submissions.map((submission) => (
              <div key={submission.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarImage src={submission.user?.avatar_url} />
                  {/* ✅ هنا عدلنا الاسم ليقرأ من full_name */}
                  <AvatarFallback>{getInitials(submission.user?.full_name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  {/* ✅ وهنا كمان */}
                  <p className="font-medium text-foreground text-sm truncate">
                    {submission.user?.full_name || "Unknown Student"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{submission.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {submission.course?.title} • {formatDate(submission.submitted_at)}
                  </p>
                </div>
                {submission.status === "pending" ? (
                  <Button size="sm" className="h-8" asChild>
                    <Link href={`/instructor/submissions/${submission.id}`}>
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Review
                    </Link>
                  </Button>
                ) : (
                  <Badge className="bg-green-500/10 text-green-500 border-0">
                    <CheckCircle className="mr-1 h-3 w-3" />
                    {submission.grade ? `${submission.grade}%` : 'Graded'}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}