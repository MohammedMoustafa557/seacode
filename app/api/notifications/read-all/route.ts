import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function POST(request: Request) {
  try {
    const { userId } = await request.json()
    const db = getDatabase()
    db.markAllNotificationsRead(userId)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Failed to mark notifications read" }, { status: 500 })
  }
}
