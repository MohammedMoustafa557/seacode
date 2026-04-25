import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase.from("study_circles").select("*")
  if (error) return NextResponse.json({ error: "Failed to fetch study circles" }, { status: 500 })

  return NextResponse.json({ studyCircles: data })
}
