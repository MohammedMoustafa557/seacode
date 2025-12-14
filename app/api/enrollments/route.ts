import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")
  const courseId = searchParams.get("courseId")

  let query = supabase.from("enrollments").select("*")

  if (userId) query = query.eq("user_id", userId)
  if (courseId) query = query.eq("course_id", courseId)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Mapping
  const enrollments = data.map(e => ({
    id: e.id,
    userId: e.user_id,
    courseId: e.course_id,
    status: e.status,
    progress: e.progress,
    startedAt: e.started_at,
    completedAt: e.completed_at
  }))

  return NextResponse.json({ enrollments })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const { data, error } = await supabase
      .from("enrollments")
      .insert([{
        user_id: body.userId,
        course_id: body.courseId,
        status: 'active',
        progress: 0,
        started_at: new Date().toISOString()
      }])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ enrollment: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}