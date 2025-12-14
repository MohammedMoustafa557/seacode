import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")

  let query = supabase.from("projects").select("*").order("created_at", { ascending: false })

  if (userId) query = query.eq("user_id", userId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const projects = data.map(p => ({
    id: p.id,
    userId: p.user_id,
    title: p.title,
    description: p.description,
    imageUrl: p.image_url,
    demoUrl: p.demo_url,
    githubUrl: p.github_url,
    tags: p.tags,
    likes: p.likes
  }))

  return NextResponse.json({ projects })
}