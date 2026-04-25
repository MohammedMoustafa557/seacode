import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/utils/supabase/server"

const PISTON_API_URL = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston/execute"

const RunCodeSchema = z.object({
  language: z.string().min(1).max(50),
  version: z.string().min(1).max(20),
  code: z.string().max(50_000),
})

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const parsed = RunCodeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const { language, version, code } = parsed.data

    const response = await fetch(PISTON_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, version, files: [{ content: code }] }),
    })

    if (!response.ok) {
      return NextResponse.json({ error: "Code execution service unavailable" }, { status: 500 })
    }

    const result = await response.json()
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "An internal server error occurred" }, { status: 500 })
  }
}
