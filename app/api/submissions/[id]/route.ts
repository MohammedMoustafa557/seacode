import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"

const GradeSchema = z.object({
  grade: z.number().min(0).max(100).optional(),
  feedback: z.string().max(2000).optional(),
  status: z.enum(["pending", "graded", "returned"]).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const isPrivileged = profile?.role === "instructor" || profile?.role === "admin"

    if (!isPrivileged) {
      return NextResponse.json({ error: "Forbidden: only instructors may grade submissions" }, { status: 403 })
    }

    const body = await request.json()
    const parsed = GradeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const updates: Record<string, unknown> = {}
    if (parsed.data.grade !== undefined) {
      updates.grade = parsed.data.grade
      updates.graded_at = new Date().toISOString()
      updates.status = parsed.data.status ?? "graded"
    }
    if (parsed.data.feedback !== undefined) updates.instructor_feedback = parsed.data.feedback
    if (parsed.data.status !== undefined) updates.status = parsed.data.status

    const { data, error } = await supabase
      .from("submissions")
      .update(updates)
      .eq("id", id)
      .select()
      .single()

    if (error) throw error
    if (!data) return NextResponse.json({ error: "Submission not found" }, { status: 404 })

    return NextResponse.json({ submission: data })
  } catch {
    return NextResponse.json({ error: "Failed to update submission" }, { status: 500 })
  }
}
