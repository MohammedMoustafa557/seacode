"use client"

import { ParentLayout } from "@/components/parent/parent-layout"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MessageSquare, Star, ThumbsUp, AlertCircle, TrendingUp } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useFeedback } from "@/hooks/use-feedback"

const ratingColors: Record<string, string> = {
  Outstanding: "bg-emerald-500/10 text-emerald-500",
  Excellent: "bg-green-500/10 text-green-500",
  Good: "bg-cyan-500/10 text-cyan-500",
  "Needs Attention": "bg-amber-500/10 text-amber-500",
}

const typeIcons: Record<string, typeof Star> = {
  progress: TrendingUp,
  assignment: ThumbsUp,
  achievement: Star,
  behavior: AlertCircle,
}

export default function ParentFeedbackPage() {
  const { user: parentUser } = useAuth()
  const linkedStudentId = parentUser?.linkedStudentIds?.[0]
  const { feedback, isLoading } = useFeedback({ studentId: linkedStudentId })

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const getRating = (rating?: number, type?: string) => {
    if (rating && rating >= 5) return "Outstanding"
    if (rating && rating >= 4) return "Excellent"
    if (rating && rating >= 3) return "Good"
    if (type === "behavior") return "Needs Attention"
    return "Good"
  }

  // Calculate stats
  const positiveFeedback = feedback.filter((f) => f.rating && f.rating >= 4).length
  const suggestions = feedback.filter((f) => f.type === "assignment" || f.type === "progress").length
  const needsAttention = feedback.filter((f) => f.type === "behavior" || (f.rating && f.rating < 3)).length

  if (isLoading) {
    return (
      <ParentLayout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        </div>
      </ParentLayout>
    )
  }

  return (
    <ParentLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Instructor Feedback</h1>
            <p className="text-muted-foreground">View feedback and comments from instructors</p>
          </div>
          <Button variant="outline" className="bg-transparent">
            <MessageSquare className="mr-2 h-4 w-4" />
            Message Instructor
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-foreground">{feedback.length}</p>
              <p className="text-sm text-muted-foreground">Total Feedback</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-green-500">{positiveFeedback}</p>
              <p className="text-sm text-muted-foreground">Positive</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-cyan-500">{suggestions}</p>
              <p className="text-sm text-muted-foreground">Suggestions</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-500">{needsAttention}</p>
              <p className="text-sm text-muted-foreground">Needs Attention</p>
            </CardContent>
          </Card>
        </div>

        {feedback.length === 0 ? (
          <Card className="bg-card border-border">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No feedback yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {feedback.map((item) => {
              const TypeIcon = typeIcons[item.type] || TrendingUp
              const rating = getRating(item.rating, item.type)
              return (
                <Card key={item.id} className="bg-card border-border">
                  <CardContent className="p-5">
                    <div className="flex gap-4">
                      <Avatar className="h-12 w-12 flex-shrink-0">
                        <AvatarImage src="/placeholder.svg" />
                        <AvatarFallback>{getInitials(item.instructorName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-foreground capitalize">
                                {item.type} Feedback - {item.courseName}
                              </h3>
                              <TypeIcon
                                className={`h-4 w-4 ${
                                  item.type === "achievement"
                                    ? "text-amber-400"
                                    : item.type === "behavior"
                                      ? "text-amber-500"
                                      : "text-cyan-500"
                                }`}
                              />
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {item.instructorName} • {item.courseName} • {formatDate(item.createdAt)}
                            </p>
                          </div>
                          <Badge className={`${ratingColors[rating]} border-0 flex-shrink-0`}>{rating}</Badge>
                        </div>
                        <p className="mt-3 text-sm text-foreground/90 leading-relaxed">{item.content}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </ParentLayout>
  )
}
