import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"
import { stripHtml } from "@/lib/sanitize"

const PostSchema = z.object({
  content: z.string().min(1).max(5000),
  imageUrl: z.string().url().optional().nullable(),
})

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("posts")
    .select(`*, author:profiles ( id, full_name, avatar_url, role )`)
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 })

  const posts = data.map(p => ({
    id: p.id,
    content: p.content,
    imageUrl: p.image_url,
    likes: p.likes || [],
    createdAt: p.created_at,
    author: p.author
      ? { id: p.author.id, name: p.author.full_name, avatar: p.author.avatar_url, role: p.author.role }
      : null,
    comments: [],
  }))

  return NextResponse.json({ posts })
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const parsed = PostSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("posts")
      .insert([{
        author_id: user.id,
        content: stripHtml(parsed.data.content),
        image_url: parsed.data.imageUrl ?? null,
      }])
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ post: data })
  } catch {
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 })
  }
}
