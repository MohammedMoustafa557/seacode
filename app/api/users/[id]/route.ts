import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDatabase()
  const user = db.getUserById(id)

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const { password, ...safeUser } = user
  return NextResponse.json({ user: safeUser })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const updates = await request.json()
    const db = getDatabase()
    const user = db.updateUser(id, updates)

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const { password, ...safeUser } = user
    return NextResponse.json({ user: safeUser })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDatabase()
  const deleted = db.deleteUser(id)

  if (!deleted) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true })
}
