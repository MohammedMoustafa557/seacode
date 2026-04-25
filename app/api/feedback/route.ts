import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const studentId = searchParams.get("studentId")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  const isPrivileged = profile?.role === "admin" || profile?.role === "instructor"

  // Students may only view their own feedback
  if (studentId && studentId !== user.id && !isPrivileged) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const targetId = studentId || user.id

  const { data, error } = await supabase
    .from("feedback")
    .select("*")
    .eq("student_id", targetId)
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: "Failed to fetch feedback" }, { status: 500 })

  const feedback = data.map(f => ({
    id: f.id,
    studentId: f.student_id,
    instructorId: f.instructor_id,
    rating: f.rating,
    comment: f.comment,
    createdAt: f.created_at,
  }))

  return NextResponse.json({ feedback })
}
