"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, BookOpen, DollarSign, TrendingUp, GraduationCap, Video } from "lucide-react"
import { useAnalytics } from "@/hooks/use-analytics"
import { useSessions } from "@/hooks/use-sessions"

export function AdminStats() {
  const { analytics, isLoading } = useAnalytics()
  const { sessions } = useSessions()

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    )
  }

  const stats = [
    {
      label: "Total Users",
      value: analytics?.totalUsers.toLocaleString() || "0",
      change: "+12%",
      icon: Users,
    },
    {
      label: "Active Students",
      value: analytics?.totalStudents.toLocaleString() || "0",
      change: "+8%",
      icon: GraduationCap,
    },
    {
      label: "Total Courses",
      value: analytics?.totalCourses.toString() || "0",
      change: "+5",
      icon: BookOpen,
    },
    {
      label: "Monthly Revenue",
      value: `$${((analytics?.totalRevenue || 0) / 12).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      change: "+23%",
      icon: DollarSign,
    },
    {
      label: "Completion Rate",
      value: `${analytics?.courseCompletionRate || 0}%`,
      change: "+4%",
      icon: TrendingUp,
    },
    {
      label: "Live Sessions",
      value: sessions.length.toString(),
      change: "+18",
      icon: Video,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat) => (
        <Card key={stat.label} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <span className="text-xs font-medium text-green-500">{stat.change}</span>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
