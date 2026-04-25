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
  const status = searchParams.get("status")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  const isPrivileged = profile?.role === "admin" || profile?.role === "instructor"

  if (userId && userId !== user.id && !isPrivileged) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const targetUserId = userId || user.id

  let query = supabase.from("submissions").select("*").order('submitted_at', { ascending: false })

  if (!isPrivileged) {
    query = query.eq("user_id", targetUserId)
  } else if (userId) {
    query = query.eq("user_id", userId)
  }

  if (courseId) query = query.eq("course_id", courseId)
  if (status) query = query.eq("status", status)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const submissions = data.map(s => ({
    id: s.id,
    userId: s.user_id,
    courseId: s.course_id,
    title: s.title,
    fileUrl: s.file_url,
    status: s.status,
    grade: s.grade,
    feedback: s.instructor_feedback,
    submittedAt: s.submitted_at
  }))

  return NextResponse.json({ submissions })
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    if (!body.courseId || !body.title) {
      return NextResponse.json({ error: "Missing required fields: courseId, title" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("submissions")
      .insert([{
        user_id: user.id,
        course_id: body.courseId,
        title: body.title,
        file_url: body.fileUrl,
        status: 'pending'
      }])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ submission: data })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
