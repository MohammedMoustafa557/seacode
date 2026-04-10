import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

const cohortMembers = [
  { name: "Emma Wilson", avatar: "EW", level: "Senior", progress: 92, online: true },
  { name: "James Lee", avatar: "JL", level: "Junior", progress: 78, online: true },
  { name: "Sofia Garcia", avatar: "SG", level: "Junior", progress: 65, online: false },
  { name: "Alex Kim", avatar: "AK", level: "Beginner", progress: 45, online: true },
  { name: "Ryan Thompson", avatar: "RT", level: "Junior", progress: 58, online: false },
  { name: "Maya Patel", avatar: "MP", level: "Senior", progress: 88, online: true },
]

export function MyCohort() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Cohort #42 - Web Development</CardTitle>
            <Badge variant="secondary">12 members</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your learning group for the Full-Stack Web Development track. Support each other, share resources, and grow
            together!
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cohortMembers.map((member) => (
          <Card key={member.name}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar>
                      <AvatarImage
                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`}
                      />
                      <AvatarFallback>{member.avatar}</AvatarFallback>
                    </Avatar>
                    {member.online && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-green-500" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{member.name}</p>
                    <Badge variant="outline" className="text-xs">
                      {member.level}
                    </Badge>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MessageCircle className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Course Progress</span>
                  <span>{member.progress}%</span>
                </div>
                <Progress value={member.progress} className="mt-1 h-1.5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
