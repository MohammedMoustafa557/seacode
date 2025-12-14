import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")

    let query = supabase.from("users").select("*").order("created_at", { ascending: false })

    if (role) {
      query = query.eq("role", role)
    }

    const { data, error } = await query

    if (error) throw error

    // تحويل البيانات لتناسب الفرونت إند (Mapping)
    const users = data.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email, 
      role: user.role,
      avatar: user.avatar_url,
      bio: user.bio,
      xp: user.xp,
      joinedAt: user.created_at,
    }))

    return NextResponse.json({ users })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}