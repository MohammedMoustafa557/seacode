import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", user.id) // ownership enforced
      .select()
      .single()

    if (error || !data) return NextResponse.json({ error: "Notification not found" }, { status: 404 })

    return NextResponse.json({ notification: data })
  } catch {
    return NextResponse.json({ error: "Failed to mark notification as read" }, { status: 500 })
  }
}
