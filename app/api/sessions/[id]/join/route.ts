import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: session, error: fetchErr } = await supabase
      .from("live_sessions")
      .select("id, attendees")
      .eq("id", id)
      .single()

    if (fetchErr || !session) return NextResponse.json({ error: "Session not found" }, { status: 404 })

    const attendees: string[] = session.attendees || []
    if (attendees.includes(user.id)) {
      return NextResponse.json({ session, alreadyJoined: true })
    }

    const { data, error } = await supabase
      .from("live_sessions")
      .update({ attendees: [...attendees, user.id] })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ session: data })
  } catch {
    return NextResponse.json({ error: "Failed to join session" }, { status: 500 })
  }
}
