import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const studentId = searchParams.get("studentId")

  let query = supabase.from("feedback").select("*").order("created_at", { ascending: false })

  if (studentId) query = query.eq("student_id", studentId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const feedback = data.map(f => ({
    id: f.id,
    studentId: f.student_id,
    instructorId: f.instructor_id,
    rating: f.rating,
    comment: f.comment,
    createdAt: f.created_at
  }))

  return NextResponse.json({ feedback })
}