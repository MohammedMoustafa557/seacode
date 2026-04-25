import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"

const PatchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().min(0).optional(),
  thumbnail_url: z.string().url().optional().nullable(),
  intro_video_url: z.string().url().optional().nullable(),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  category: z.string().max(100).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
})

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: course, error } = await supabase
      .from("courses")
      .select("*")
      .eq("id", id)
      .single()

    if (error || !course) return NextResponse.json({ error: "Course not found" }, { status: 404 })

    const { data: modules } = await supabase
      .from("modules")
      .select("*")
      .eq("course_id", id)
      .order("order_index", { ascending: true })

    return NextResponse.json({ course, modules: modules || [] })
  } catch {
    return NextResponse.json({ error: "Failed to fetch course" }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: course, error: fetchErr } = await supabase
      .from("courses")
      .select("instructor_id")
      .eq("id", id)
      .single()

    if (fetchErr || !course) return NextResponse.json({ error: "Course not found" }, { status: 404 })

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const isAdmin = profile?.role === "admin"

    if (course.instructor_id !== user.id && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("courses")
      .update(parsed.data)
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ course: data })
  } catch {
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 })
    }

    const { error } = await supabase.from("courses").delete().eq("id", id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 })
  }
}
