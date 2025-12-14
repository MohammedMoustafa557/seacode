import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { userId } = await request.json()
    const db = getDatabase()
    const session = db.joinSession(id, userId)

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
    }

    return NextResponse.json({ session })
  } catch (error) {
    return NextResponse.json({ error: "Failed to join session" }, { status: 500 })
  }
}
