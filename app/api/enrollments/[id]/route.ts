import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const updates = await request.json()
    const db = getDatabase()
    const enrollment = db.updateEnrollment(id, updates)

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 })
    }

    return NextResponse.json({ enrollment })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update enrollment" }, { status: 500 })
  }
}
