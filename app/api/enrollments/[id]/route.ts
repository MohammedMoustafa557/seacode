import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"

const PatchSchema = z.object({
  progress: z.number().min(0).max(100).optional(),
  status: z.enum(["active", "completed", "dropped"]).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch enrollment and verify ownership
    const { data: existing, error: fetchErr } = await supabase
      .from("enrollments")
      .select("user_id")
      .eq("id", id)
      .single()

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 })
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const isPrivileged = profile?.role === "admin" || profile?.role === "instructor"

    if (existing.user_id !== user.id && !isPrivileged) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const updates: Record<string, unknown> = {}
    if (parsed.data.progress !== undefined) updates.progress = parsed.data.progress
    if (parsed.data.status !== undefined) {
      updates.status = parsed.data.status
      if (parsed.data.status === "completed") updates.completed_at = new Date().toISOString()
    }

    const { data, error } = await supabase
      .from("enrollments")
      .update(updates)
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ enrollment: data })
  } catch {
    return NextResponse.json({ error: "Failed to update enrollment" }, { status: 500 })
  }
}
