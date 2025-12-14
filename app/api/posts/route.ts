import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET() {
  // بنجيب البوستات ومعاها بيانات الشخص اللي كتبها (Join)
  const { data, error } = await supabase
    .from("posts")
    .select(`
      *,
      author:users ( id, name, avatar_url, role )
    `)
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const posts = data.map(p => ({
    id: p.id,
    content: p.content,
    imageUrl: p.image_url,
    likes: p.likes || [],
    createdAt: p.created_at,
    author: {
      id: p.author.id,
      name: p.author.name,
      avatar: p.author.avatar_url,
      role: p.author.role
    },
    comments: [] // ممكن نجيب الكومنتات بطلب منفصل لو حابب
  }))

  return NextResponse.json({ posts })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { data, error } = await supabase
      .from("posts")
      .insert([{
        author_id: body.authorId,
        content: body.content,
        image_url: body.imageUrl
      }])
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ post: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}