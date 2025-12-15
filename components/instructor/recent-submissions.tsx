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
              user:profiles!submissions_user_id_fkey(full_name, avatar_url),
              course:courses!submissions_course_id_fkey(title)
          `)
          .order('submitted_at', { ascending: false })
          .limit(5)
        
        if (data) setSubmissions(data)
        if (error) console.error("Error fetching submissions:", error)
          
      } catch (error) {
        console.error("Unexpected error:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSubmissions()
  }, [instructorId])

  const getInitials = (name: string) => {
    return (name || "ST")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A"
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)

    if (hours < 1) return "Just now"
    if (hours < 24) return `${hours} h ago`
    if (days === 1) return "Yesterday"
    return `${days} d ago`
  }

  const pendingCount = submissions.filter((s) => s.status === "pending").length

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle>Recent Submissions</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
             {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-medium">Recent Submissions</CardTitle>
        {pendingCount > 0 && (
          <Badge variant="secondary" className="text-xs">
            <Clock className="mr-1 h-3 w-3" />
            {pendingCount} pending
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <p>No submissions yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((submission) => (
              <div key={submission.id} className="flex items-center justify-between gap-4 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3 overflow-hidden">
                  <Avatar className="h-9 w-9 border">
                    <AvatarImage src={submission.user?.avatar_url} />
                    <AvatarFallback>{getInitials(submission.user?.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="grid gap-0.5 text-sm">
                    <span className="font-medium truncate leading-none">
                      {submission.user?.full_name || "Unknown Student"}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {submission.title || "Assignment"} • {submission.course?.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(submission.submitted_at)}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {submission.status === "pending" ? (
                    <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                      <Link href={`/instructor/submissions/${submission.id}`}>
                        Review
                      </Link>
                    </Button>
                  ) : (
                    <Badge variant={submission.status === "approved" ? "default" : "destructive"} className="h-6">
                      {submission.status}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}