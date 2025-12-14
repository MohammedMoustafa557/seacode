import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const instructorId = searchParams.get("instructorId")

  let query = supabase
    .from("live_sessions")
    .select("*")
    .order("scheduled_at", { ascending: true })

  // بنجيب بس المحاضرات اللي لسه مجاش ميعادها
  const now = new Date().toISOString()
  query = query.gte("scheduled_at", now)

  if (instructorId) query = query.eq("instructor_id", instructorId)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const sessions = data.map(s => ({
    id: s.id,
    title: s.title,
    description: s.description,
    instructorId: s.instructor_id,
    scheduledAt: s.scheduled_at,
    meetingLink: s.meeting_link,
    attendees: s.attendees || []
  }))

  return NextResponse.json({ sessions })
}