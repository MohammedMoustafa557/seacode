import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Trophy, Target, Clock, Zap } from "lucide-react"

interface CourseProgressProps {
  course: {
    progress: number
    duration: string
    lessons: number
  }
}

export function CourseProgress({ course }: CourseProgressProps) {
  const completedLessons = Math.round((course.progress / 100) * course.lessons)
  const remainingTime = Math.round((1 - course.progress / 100) * Number.parseInt(course.duration))

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Your Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Overall Progress</span>
            <span className="font-medium text-foreground">{course.progress}%</span>
          </div>
          <Progress value={course.progress} className="mt-2 h-2" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-secondary/50 p-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">Completed</span>
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {completedLessons}/{course.lessons}
            </p>
          </div>
          <div className="rounded-lg bg-secondary/50 p-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-chart-2" />
              <span className="text-xs text-muted-foreground">Remaining</span>
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">{remainingTime}h</p>
          </div>
        </div>

        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Next Milestone</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Complete 5 more lessons to unlock the DOM Manipulation badge
          </p>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-chart-3/10 p-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-chart-3" />
            <span className="text-sm text-foreground">Certificate</span>
          </div>
          <span className="text-xs text-muted-foreground">25% remaining</span>
        </div>
      </CardContent>
    </Card>
  )
}
