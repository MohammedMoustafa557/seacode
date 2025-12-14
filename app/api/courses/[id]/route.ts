import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDatabase()
  const course = db.getCourseById(id)

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 })
  }

  const modules = db.getModulesByCourse(id)
  return NextResponse.json({ course, modules })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const updates = await request.json()
    const db = getDatabase()
    const course = db.updateCourse(id, updates)

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    return NextResponse.json({ course })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDatabase()
  const deleted = db.deleteCourse(id)

  if (!deleted) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true })
}
