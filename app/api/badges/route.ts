import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase.from("badges").select("*")

  if (error) return NextResponse.json({ error: "Failed to fetch badges" }, { status: 500 })

  const badges = data.map(b => ({
    id: b.id,
    name: b.name,
    description: b.description,
    icon: b.icon_url,
    xpReward: b.xp_reward,
  }))

  return NextResponse.json({ badges })
}
