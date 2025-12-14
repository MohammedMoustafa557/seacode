import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { userId } = await request.json()
    const db = getDatabase()
    const circle = db.joinStudyCircle(id, userId)

    if (!circle) {
      return NextResponse.json({ error: "Study circle not found" }, { status: 404 })
    }

    return NextResponse.json({ circle })
  } catch (error) {
    return NextResponse.json({ error: "Failed to join study circle" }, { status: 500 })
  }
}
