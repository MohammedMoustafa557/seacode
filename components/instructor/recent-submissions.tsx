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
      console.log("🚀 Fetching submissions for instructor:", instructorId);
      
      if (!instructorId) {
          setLoading(false);
          return;
      }
      
      try {
        // لاحظ هنا: الاسم submissions_user_id_fkey لازم يطابق اللي عملناه في SQL
        const { data, error } = await supabase
          .from('submissions')
          .select(`
              id, title, status, submitted_at, grade,
              user:profiles!submissions_user_id_fkey(full_name, avatar_url),
              course:courses!submissions_course_id_fkey(title)
          `)
          .order('submitted_at', { ascending: false })
          .limit(5)
        
        console.log("📡 Supabase Response:", { data, error });

        if (data) setSubmissions(data)
          
      } catch (error) {
        console.error("❌ Catch Error:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSubmissions()
  }, [instructorId])

  const getInitials = (name: string) => {
    return (name || "U").slice(0, 2).toUpperCase();
  }

  const formatDate = (dateStr: string) => {
    if(!dateStr) return "";
    return new Date(dateStr).toLocaleDateString();
  }

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle>Recent Submissions</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-20 w-full" /></CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Submissions</CardTitle>
        <Badge variant="secondary">
            {submissions.filter(s => s.status === "pending").length} pending
        </Badge>
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-muted-foreground">No submissions found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((submission) => (
              <div key={submission.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Avatar className="h-9 w-9 border">
                  <AvatarImage src={submission.user?.avatar_url} />
                  <AvatarFallback>{getInitials(submission.user?.full_name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {submission.user?.full_name || "Unknown"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {submission.course?.title} • {formatDate(submission.submitted_at)}
                  </p>
                </div>
                <Button size="sm" asChild>
                    <Link href={`/instructor/submissions/${submission.id}`}>Review</Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}