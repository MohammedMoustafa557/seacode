import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET() {
  const { data, error } = await supabase.from("badges").select("*")
  
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const badges = data.map(b => ({
    id: b.id,
    name: b.name,
    description: b.description,
    icon: b.icon_url,
    xpReward: b.xp_reward
  }))

  return NextResponse.json({ badges })
}