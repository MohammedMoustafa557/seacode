import { NextResponse } from "next/server"
import { z } from "zod"
import { adminMessaging } from "@/lib/firebase-admin"
import { createClient } from "@/utils/supabase/server"

const EventSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000),
  imageUrl: z.string().url().optional().nullable(),
  targetGroup: z.string().max(100).optional(),
  eventTime: z.string().datetime().optional(),
})

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 })
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: "Push notifications are not configured" }, { status: 503 })
    }

    const body = await req.json()
    const parsed = EventSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
    }

    const { title, description, imageUrl, targetGroup, eventTime } = parsed.data

    const message = {
      notification: {
        title,
        body: description,
        ...(imageUrl ? { image: imageUrl } : {}),
      },
      topic: targetGroup || "all",
      data: {
        time: eventTime || new Date().toISOString(),
        type: "event",
      },
    }

    const response = await adminMessaging.send(message)
    return NextResponse.json({ success: true, messageId: response })
  } catch {
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 })
  }
}
