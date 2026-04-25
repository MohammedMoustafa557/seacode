import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const instructorId = searchParams.get("instructorId")

  const now = new Date().toISOString()
  let query = supabase
    .from("live_sessions")
    .select("*")
    .gte("scheduled_at", now)
    .order("scheduled_at", { ascending: true })

  if (instructorId) query = query.eq("instructor_id", instructorId)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 })

  const sessions = data.map(s => ({
    id: s.id,
    title: s.title,
    description: s.description,
    instructorId: s.instructor_id,
    scheduledAt: s.scheduled_at,
    meetingLink: s.meeting_link,
    attendees: s.attendees || [],
  }))

  return NextResponse.json({ sessions })
}
