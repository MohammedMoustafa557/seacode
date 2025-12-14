import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDatabase()
  const notification = db.markNotificationRead(id)

  if (!notification) {
    return NextResponse.json({ error: "Notification not found" }, { status: 404 })
  }

  return NextResponse.json({ notification })
}
