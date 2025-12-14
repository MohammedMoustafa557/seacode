"use client"

import { useState } from "react"
import { Heart, MessageCircle, Share2, Code2, MoreHorizontal } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"

const posts = [
  {
    id: 1,
    author: "Sarah Chen",
    avatar: "SC",
    role: "Instructor",
    time: "2 hours ago",
    content:
      "Just finished recording the new async/await module! Can't wait for you all to dive in. Any questions about promises before we get started?",
    likes: 42,
    comments: 12,
    hasCode: false,
  },
  {
    id: 2,
    author: "Mike Johnson",
    avatar: "MJ",
    role: "Student",
    time: "5 hours ago",
    content:
      "Finally figured out how to properly handle errors in async functions! Here's a pattern I found really useful:",
    code: `async function fetchData() {
  try {
    const response = await fetch('/api/data');
    if (!response.ok) throw new Error('Failed');
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    return null;
  }
}`,
    likes: 28,
    comments: 8,
    hasCode: true,
  },
  {
    id: 3,
    author: "Emma Wilson",
    avatar: "EW",
    role: "Mentor",
    time: "1 day ago",
    content:
      "Reminder: Our weekly study group meets tomorrow at 3 PM! We'll be reviewing React hooks. Don't forget to bring your questions!",
    likes: 35,
    comments: 15,
    hasCode: false,
  },
]

export function CommunityFeed() {
  const [newPost, setNewPost] = useState("")
  const [likedPosts, setLikedPosts] = useState<number[]>([])

  const toggleLike = (postId: number) => {
    setLikedPosts((prev) => (prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]))
  }

  return (
    <div className="space-y-6">
      {/* New post */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Avatar>
              <AvatarImage src="/student-avatar.png" />
              <AvatarFallback>JD</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <Textarea
                placeholder="Share something with the community..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                className="min-h-[80px] resize-none"
              />
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="sm">
                  <Code2 className="mr-2 h-4 w-4" />
                  Add Code
                </Button>
                <Button disabled={!newPost.trim()}>Post</Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Posts feed */}
      {posts.map((post) => (
        <Card key={post.id}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarImage
                    src={`/.jpg?key=kgglk&height=40&width=40&query=${post.author} avatar`}
                  />
                  <AvatarFallback>{post.avatar}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{post.author}</span>
                    <Badge variant={post.role === "Instructor" ? "default" : "secondary"} className="text-xs">
                      {post.role}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">{post.time}</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground">{post.content}</p>

            {post.hasCode && post.code && (
              <div className="overflow-hidden rounded-lg border border-border bg-muted/50">
                <div className="flex items-center justify-between bg-muted px-3 py-1.5">
                  <span className="text-xs text-muted-foreground">JavaScript</span>
                  <Button variant="ghost" size="sm" className="h-6 text-xs">
                    Copy
                  </Button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-sm text-foreground">
                  <code>{post.code}</code>
                </pre>
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <Button
                variant="ghost"
                size="sm"
                className={likedPosts.includes(post.id) ? "text-red-500" : ""}
                onClick={() => toggleLike(post.id)}
              >
                <Heart className={`mr-1 h-4 w-4 ${likedPosts.includes(post.id) ? "fill-current" : ""}`} />
                {post.likes + (likedPosts.includes(post.id) ? 1 : 0)}
              </Button>
              <Button variant="ghost" size="sm">
                <MessageCircle className="mr-1 h-4 w-4" />
                {post.comments}
              </Button>
              <Button variant="ghost" size="sm">
                <Share2 className="mr-1 h-4 w-4" />
                Share
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
