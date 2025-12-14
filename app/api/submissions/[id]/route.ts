import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const updates = await request.json()
    const db = getDatabase()

    // If grading, add graded timestamp
    if (updates.grade !== undefined) {
      updates.gradedAt = new Date().toISOString()
      updates.status = "graded"
    }

    const submission = db.updateSubmission(id, updates)

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    return NextResponse.json({ submission })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update submission" }, { status: 500 })
  }
}
