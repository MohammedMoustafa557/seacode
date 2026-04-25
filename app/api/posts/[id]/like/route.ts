import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Fetch current likes array
    const { data: post, error: fetchErr } = await supabase
      .from("posts")
      .select("likes")
      .eq("id", id)
      .single()

    if (fetchErr || !post) return NextResponse.json({ error: "Post not found" }, { status: 404 })

    const likes: string[] = post.likes || []
    const already = likes.includes(user.id)
    const updatedLikes = already ? likes.filter(uid => uid !== user.id) : [...likes, user.id]

    const { data, error } = await supabase
      .from("posts")
      .update({ likes: updatedLikes })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ post: data, liked: !already })
  } catch {
    return NextResponse.json({ error: "Failed to toggle like" }, { status: 500 })
  }
}
