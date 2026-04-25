import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Verify circle exists
    const { data: circle, error: fetchErr } = await supabase
      .from("study_circles")
      .select("id, members")
      .eq("id", id)
      .single()

    if (fetchErr || !circle) return NextResponse.json({ error: "Study circle not found" }, { status: 404 })

    const members: string[] = circle.members || []
    if (members.includes(user.id)) {
      return NextResponse.json({ error: "Already a member" }, { status: 409 })
    }

    const { data, error } = await supabase
      .from("study_circles")
      .update({ members: [...members, user.id] })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ circle: data })
  } catch {
    return NextResponse.json({ error: "Failed to join study circle" }, { status: 500 })
  }
}
