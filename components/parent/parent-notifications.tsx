import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle2, Info, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

const notifications = [
  {
    id: 1,
    type: "warning",
    message: "Alex missed the last live session for JavaScript Fundamentals",
    time: "2 hours ago",
    icon: AlertTriangle,
  },
  {
    id: 2,
    type: "success",
    message: "Great job! Alex completed the CSS Layout Project with 88%",
    time: "Yesterday",
    icon: CheckCircle2,
  },
  {
    id: 3,
    type: "info",
    message: "New assignment: DOM Manipulation Exercise due Dec 5",
    time: "2 days ago",
    icon: Info,
  },
  {
    id: 4,
    type: "reminder",
    message: "Upcoming live session: Advanced JavaScript Patterns tomorrow at 5 PM",
    time: "3 days ago",
    icon: Clock,
  },
]

export function ParentNotifications() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Recent Notifications</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={cn(
                "flex gap-3 rounded-lg border p-3",
                notification.type === "warning" && "border-yellow-500/30 bg-yellow-500/10",
                notification.type === "success" && "border-green-500/30 bg-green-500/10",
                notification.type === "info" && "border-primary/30 bg-primary/10",
                notification.type === "reminder" && "border-border bg-secondary",
              )}
            >
              <notification.icon
                className={cn(
                  "mt-0.5 h-5 w-5 shrink-0",
                  notification.type === "warning" && "text-yellow-500",
                  notification.type === "success" && "text-green-500",
                  notification.type === "info" && "text-primary",
                  notification.type === "reminder" && "text-muted-foreground",
                )}
              />
              <div className="flex-1">
                <p className="text-sm text-foreground">{notification.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">{notification.time}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
