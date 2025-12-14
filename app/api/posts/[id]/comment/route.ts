import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/db/database"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { userId, userName, content } = await request.json()
    const db = getDatabase()
    const post = db.addComment(id, { userId, userName, content })

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 })
    }

    return NextResponse.json({ post })
  } catch (error) {
    return NextResponse.json({ error: "Failed to add comment" }, { status: 500 })
  }
}
