"use client"

import { ParentLayout } from "@/components/parent/parent-layout"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Clock, BookOpen, CheckCircle, Play } from "lucide-react"
import Image from "next/image"

const enrolledCourses = [
  {
    id: 1,
    title: "HTML Fundamentals",
    instructor: "Sarah Chen",
    progress: 100,
    status: "completed",
    grade: "A",
    completedDate: "Nov 15, 2024",
    image: "/html-code-editor-dark-theme.jpg",
  },
  {
    id: 2,
    title: "CSS & Tailwind",
    instructor: "Lisa Martinez",
    progress: 100,
    status: "completed",
    grade: "A-",
    completedDate: "Dec 1, 2024",
    image: "/css-styling-code-dark-theme.jpg",
  },
  {
    id: 3,
    title: "JavaScript Basics",
    instructor: "Sarah Chen",
    progress: 72,
    status: "in-progress",
    currentLesson: "Async/Await",
    nextSession: "Tomorrow 3PM",
    image: "/javascript-code-dark-theme.jpg",
  },
  {
    id: 4,
    title: "React Fundamentals",
    instructor: "Sarah Chen",
    progress: 15,
    status: "in-progress",
    currentLesson: "Components",
    nextSession: "Dec 8 2PM",
    image: "/react-component-code-dark-theme.jpg",
  },
]

export default function ParentCoursesPage() {
  return (
    <ParentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Enrolled Courses</h1>
          <p className="text-muted-foreground">View Alex&apos;s course enrollments and progress</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-foreground">4</p>
              <p className="text-sm text-muted-foreground">Total Courses</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-green-500">2</p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-cyan-500">2</p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-foreground">A-</p>
              <p className="text-sm text-muted-foreground">Average Grade</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {enrolledCourses.map((course) => (
            <Card key={course.id} className="bg-card border-border">
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="relative h-24 w-40 rounded-lg overflow-hidden flex-shrink-0">
                    <Image src={course.image || "/placeholder.svg"} alt={course.title} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">{course.title}</h3>
                        <p className="text-sm text-muted-foreground">Instructor: {course.instructor}</p>
                      </div>
                      <Badge
                        className={`${
                          course.status === "completed"
                            ? "bg-green-500/10 text-green-500"
                            : "bg-cyan-500/10 text-cyan-500"
                        } border-0`}
                      >
                        {course.status === "completed" ? (
                          <>
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Completed
                          </>
                        ) : (
                          <>
                            <Play className="mr-1 h-3 w-3" />
                            In Progress
                          </>
                        )}
                      </Badge>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="text-foreground">{course.progress}%</span>
                      </div>
                      <Progress value={course.progress} className="h-2" />
                    </div>

                    <div className="mt-3 flex items-center gap-4 text-sm">
                      {course.status === "completed" ? (
                        <>
                          <span className="text-muted-foreground">
                            Grade: <span className="text-foreground font-medium">{course.grade}</span>
                          </span>
                          <span className="text-muted-foreground">
                            Completed: <span className="text-foreground">{course.completedDate}</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <BookOpen className="h-3.5 w-3.5" />
                            Current: <span className="text-foreground">{course.currentLesson}</span>
                          </span>
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            Next: <span className="text-foreground">{course.nextSession}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </ParentLayout>
  )
}
