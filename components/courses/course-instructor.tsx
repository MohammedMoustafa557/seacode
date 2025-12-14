import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { MessageSquare } from "lucide-react"

interface CourseInstructorProps {
  instructor: {
    name: string
    avatar: string
    role: string
    bio: string
  }
}

export function CourseInstructor({ instructor }: CourseInstructorProps) {
  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Instructor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={instructor.avatar || "/placeholder.svg"} alt={instructor.name} />
            <AvatarFallback>
              {instructor.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{instructor.name}</p>
            <p className="text-sm text-muted-foreground">{instructor.role}</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{instructor.bio}</p>
        <Button variant="outline" className="w-full bg-transparent">
          <MessageSquare className="mr-2 h-4 w-4" />
          Ask a Question
        </Button>
      </CardContent>
    </Card>
  )
}
