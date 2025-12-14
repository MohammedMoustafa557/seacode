"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Video, Calendar, Clock, Users } from "lucide-react"

export function UpcomingSessions({ instructorId }: { instructorId: string }) {
  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSessions() {
      if (!instructorId) return
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('live_sessions')
          .select('*')
          .eq('instructor_id', instructorId)
          .gte('scheduled_at', new Date().toISOString()) // الجلسات القادمة فقط
          .order('scheduled_at', { ascending: true })
          .limit(3)

        if (error) throw error
        if (data) setSessions(data)
      } catch (error) {
        console.error("Error fetching sessions:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSessions()
  }, [instructorId])

  // دوال تنسيق الوقت والتاريخ
  const getDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (date.toDateString() === today.toDateString()) return "Today"
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow"
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const getTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground text-base">Upcoming Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-foreground text-base">Upcoming Sessions</CardTitle>
        <Button variant="ghost" size="sm">
          View All
        </Button>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
            <p className="text-center text-muted-foreground py-4 text-sm">No upcoming sessions scheduled.</p>
        ) : (
            <div className="space-y-3">
            {sessions.map((session) => (
                <div key={session.id} className="p-3 rounded-lg bg-muted/30 space-y-2">
                <div className="flex items-start justify-between">
                    <div>
                    <p className="font-medium text-foreground text-sm">{session.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                        {/* بما أن جدول live_sessions الحالي لا يحتوي على course_id، نعرض الوصف بدلاً منه */}
                        {session.description || "General Session"}
                    </p>
                    </div>
                    <Button size="sm" variant="outline" className="bg-transparent h-7 text-xs" onClick={() => window.open(session.meeting_link, '_blank')}>
                    <Video className="mr-1 h-3 w-3" />
                    Start
                    </Button>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {getDate(session.scheduled_at)}
                    </span>
                    <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {getTime(session.scheduled_at)}
                    </span>
                    <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {session.attendees?.length || 0}
                    </span>
                </div>
                </div>
            ))}
            </div>
        )}
      </CardContent>
    </Card>
  )
}