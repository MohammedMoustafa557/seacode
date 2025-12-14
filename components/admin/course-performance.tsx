"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

const courses = [
  { name: "React Fundamentals", students: 2340, completion: 82, revenue: "$45,600", status: "active" },
  { name: "Next.js Mastery", students: 1890, completion: 76, revenue: "$38,200", status: "active" },
  { name: "JavaScript Basics", students: 3120, completion: 91, revenue: "$52,400", status: "active" },
  { name: "Clean Code Principles", students: 1560, completion: 68, revenue: "$28,900", status: "active" },
  { name: "CSS & Tailwind", students: 2080, completion: 85, revenue: "$36,700", status: "draft" },
]

export function CoursePerformance() {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Course Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {courses.map((course) => (
            <div key={course.name} className="flex items-center gap-4 p-3 rounded-lg bg-muted/30">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-foreground truncate">{course.name}</p>
                  <Badge variant={course.status === "active" ? "default" : "secondary"} className="text-xs">
                    {course.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                  <span>{course.students.toLocaleString()} students</span>
                  <span>{course.revenue}</span>
                </div>
              </div>
              <div className="w-32 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Completion</span>
                  <span className="text-foreground">{course.completion}%</span>
                </div>
                <Progress value={course.completion} className="h-1.5" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
