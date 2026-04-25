import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")
  const courseId = searchParams.get("courseId")

  // Users can only query their own enrollments; admins may query others
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  const isAdmin = profile?.role === "admin"

  if (userId && userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const targetUserId = userId || user.id

  let query = supabase.from("enrollments").select("*").eq("user_id", targetUserId)
  if (courseId) query = query.eq("course_id", courseId)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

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
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    if (!body.courseId) {
      return NextResponse.json({ error: "courseId is required" }, { status: 400 })
    }

    // Users can only enroll themselves
    if (body.userId && body.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Duplicate enrollment check
    const { data: existing } = await supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", body.courseId)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ error: "Already enrolled in this course" }, { status: 409 })
    }

    const { data, error } = await supabase
      .from("enrollments")
      .insert([{
        user_id: user.id,
        course_id: body.courseId,
        status: 'active',
        progress: 0,
        started_at: new Date().toISOString()
      }])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ enrollment: data })
  } catch {
    return NextResponse.json({ error: "Failed to create enrollment" }, { status: 500 })
  }
}
