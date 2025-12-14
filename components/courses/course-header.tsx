import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Users, Star, Play, BookOpen } from "lucide-react"
import Link from "next/link"

interface CourseHeaderProps {
  course: {
    id: string
    title: string
    description: string
    image: string
    duration: string
    lessons: number
    students: number
    level: string
    rating: number
  }
}

export function CourseHeader({ course }: CourseHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card/50">
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-transparent" />
      <img
        src={course.image || "/placeholder.svg"}
        alt={course.title}
        className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-30"
      />

      <div className="relative p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">{course.level}</Badge>
          <div className="flex items-center gap-1 text-sm text-chart-4">
            <Star className="h-4 w-4 fill-current" />
            <span>{course.rating}</span>
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-foreground md:text-3xl">{course.title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{course.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {course.duration}
          </span>
          <span className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4" />
            {course.lessons} lessons
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            {course.students.toLocaleString()} students
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={`/classroom/${course.id}`}>
              <Play className="mr-2 h-4 w-4" />
              Continue Learning
            </Link>
          </Button>
          <Button variant="outline" size="lg">
            View Certificate
          </Button>
        </div>
      </div>
    </div>
  )
}
