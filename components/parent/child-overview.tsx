"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Flame, Trophy, BookOpen, Clock } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useUser } from "@/hooks/use-users"
import { useEnrollments } from "@/hooks/use-enrollments"
import { useUsers } from "@/hooks/use-users"

export function ChildOverview() {
  const { user: parentUser } = useAuth()
  const linkedStudentId = parentUser?.linkedStudentIds?.[0]
  const { user: child, isLoading: childLoading } = useUser(linkedStudentId || "")
  const { enrollments } = useEnrollments({ userId: linkedStudentId })
  const { users: allStudents } = useUsers("student")

  // Calculate rank
  const sortedStudents = [...allStudents].sort((a, b) => (b.xp || 0) - (a.xp || 0))
  const rank = sortedStudents.findIndex((s) => s.id === linkedStudentId) + 1

  // Active courses count
  const activeCourses = enrollments.filter((e) => e.status === "active").length

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  // Calculate level progress (XP to next level)
  const currentXP = child?.xp || 0
  const levelThreshold = 3000
  const levelProgress = Math.min((currentXP / levelThreshold) * 100, 100)

  if (childLoading || !child) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Child info */}
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={child.avatar || "/placeholder.svg"} />
              <AvatarFallback>{getInitials(child.name)}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-xl font-bold text-foreground">{child.name}</h2>
              <div className="mt-1 flex items-center gap-2">
                <Badge>{child.level || "Beginner"}</Badge>
                <span className="text-sm text-muted-foreground">Student</span>
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Level Progress</span>
                  <span>
                    {currentXP.toLocaleString()} / {levelThreshold.toLocaleString()} XP
                  </span>
                </div>
                <Progress value={levelProgress} className="mt-1 h-2 w-48" />
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex items-center gap-3 rounded-lg bg-secondary p-3">
              <div className="rounded-lg bg-orange-500/20 p-2">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Streak</p>
                <p className="text-lg font-bold text-foreground">{child.streak || 0} days</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-secondary p-3">
              <div className="rounded-lg bg-yellow-500/20 p-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Rank</p>
                <p className="text-lg font-bold text-foreground">#{rank || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-secondary p-3">
              <div className="rounded-lg bg-primary/20 p-2">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Courses</p>
                <p className="text-lg font-bold text-foreground">{activeCourses} active</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-secondary p-3">
              <div className="rounded-lg bg-green-500/20 p-2">
                <Clock className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total XP</p>
                <p className="text-lg font-bold text-foreground">{currentXP.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
