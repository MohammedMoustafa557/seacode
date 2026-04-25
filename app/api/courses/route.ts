import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"

const CourseSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  price: z.number().min(0).optional(),
  instructorId: z.string().uuid().optional(),
  thumbnailUrl: z.string().url().optional().nullable(),
  introVideoUrl: z.string().url().optional().nullable(),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  category: z.string().max(100).optional(),
})

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const instructorId = searchParams.get("instructorId")
  const status = searchParams.get("status")

  let query = supabase.from("courses").select("*").order("created_at", { ascending: false })

  if (instructorId) query = query.eq("instructor_id", instructorId)
  if (status) query = query.eq("status", status)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: "Failed to fetch courses" }, { status: 500 })

  const courses = data?.map(course => ({
    ...course,
    instructorId: course.instructor_id,
    createdAt: course.created_at,
    introVideoUrl: course.intro_video_url,
    thumbnailUrl: course.thumbnail_url,
    totalStudents: course.total_students,
  }))

  return NextResponse.json({ courses })
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "instructor" && profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: only instructors may create courses" }, { status: 403 })
    }

    const body = await request.json()
    const parsed = CourseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const courseData = {
      title: parsed.data.title,
      description: parsed.data.description,
      price: parsed.data.price,
      instructor_id: user.id,
      thumbnail_url: parsed.data.thumbnailUrl,
      intro_video_url: parsed.data.introVideoUrl,
      level: parsed.data.level,
      category: parsed.data.category,
      status: "draft",
    }

    const { data, error } = await supabase.from("courses").insert([courseData]).select().single()

    if (error) throw error

    const newCourse = { ...data, instructorId: data.instructor_id, createdAt: data.created_at }
    return NextResponse.json({ course: newCourse })
  } catch {
    return NextResponse.json({ error: "Failed to create course" }, { status: 500 })
  }
}
