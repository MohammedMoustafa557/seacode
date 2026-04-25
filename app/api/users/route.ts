import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")

    const { data: requestingProfile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    const isAdmin = requestingProfile?.role === "admin"

    // Only admins can query by role or get all users; others only get public info
    let query = supabase
      .from("profiles")
      .select("id, full_name, role, avatar_url, created_at")
      .order("created_at", { ascending: false })

    if (role) {
      if (!isAdmin) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
      query = query.eq("role", role)
    }

    const { data, error } = await query

    if (error) throw error

    const users = data.map((u) => ({
      id: u.id,
      name: u.full_name,
      role: u.role,
      avatar: u.avatar_url,
      joinedAt: u.created_at,
    }))

    return NextResponse.json({ users })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
