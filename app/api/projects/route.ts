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

  let query = supabase.from("projects").select("*").order("created_at", { ascending: false })

  if (userId) query = query.eq("user_id", userId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 })

  const projects = data.map(p => ({
    id: p.id,
    userId: p.user_id,
    title: p.title,
    description: p.description,
    imageUrl: p.image_url,
    demoUrl: p.demo_url,
    githubUrl: p.github_url,
    tags: p.tags,
    likes: p.likes,
  }))

  return NextResponse.json({ projects })
}
