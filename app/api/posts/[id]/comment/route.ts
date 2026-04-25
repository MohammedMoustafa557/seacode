import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"
import { stripHtml } from "@/lib/sanitize"

const CommentSchema = z.object({
  content: z.string().min(1).max(1000),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const body = await request.json()
    const parsed = CommentSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", user.id)
      .single()

    const { data, error } = await supabase
      .from("post_comments")
      .insert([{
        post_id: id,
        user_id: user.id,
        content: stripHtml(parsed.data.content),
        user_name: profile?.full_name || "User",
      }])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ comment: data })
  } catch {
    return NextResponse.json({ error: "Failed to add comment" }, { status: 500 })
  }
}
