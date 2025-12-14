import { Card, CardContent } from "@/components/ui/card"
import { BookOpen, Clock, Trophy, Target } from "lucide-react"

const stats = [
  { label: "Enrolled Courses", value: "6", icon: BookOpen, color: "text-primary" },
  { label: "Hours Learned", value: "48", icon: Clock, color: "text-chart-2" },
  { label: "Completed", value: "3", icon: Trophy, color: "text-chart-3" },
  { label: "In Progress", value: "3", icon: Target, color: "text-chart-4" },
]

export function CourseStats() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="border-border/50 bg-card/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={`rounded-lg bg-secondary p-2 ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
