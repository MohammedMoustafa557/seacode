import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")
  const courseId = searchParams.get("courseId")
  const status = searchParams.get("status")

  let query = supabase.from("submissions").select("*").order('submitted_at', { ascending: false })

  if (userId) query = query.eq("user_id", userId)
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
    const body = await request.json()
    const { data, error } = await supabase
      .from("submissions")
      .insert([{
        user_id: body.userId,
        course_id: body.courseId,
        title: body.title,
        file_url: body.fileUrl,
        status: 'pending'
      }])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ submission: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}