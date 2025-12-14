"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Bell, Mail, Calendar, Trophy, Users } from "lucide-react"

const notifications = [
  {
    category: "Learning",
    icon: Bell,
    items: [
      {
        id: "course-updates",
        label: "Course Updates",
        description: "New content added to your enrolled courses",
        enabled: true,
      },
      {
        id: "live-reminders",
        label: "Live Session Reminders",
        description: "Get notified 15 minutes before a live session",
        enabled: true,
      },
      {
        id: "assignment-due",
        label: "Assignment Deadlines",
        description: "Reminders for upcoming due dates",
        enabled: true,
      },
    ],
  },
  {
    category: "Community",
    icon: Users,
    items: [
      { id: "mentions", label: "Mentions", description: "When someone mentions you in a post", enabled: true },
      { id: "comments", label: "Comments", description: "Replies to your posts and code snippets", enabled: false },
      {
        id: "cohort-activity",
        label: "Cohort Activity",
        description: "Updates from your cohort members",
        enabled: false,
      },
    ],
  },
  {
    category: "Events",
    icon: Calendar,
    items: [
      { id: "meetup-nearby", label: "Nearby Meetups", description: "Offline events in your area", enabled: true },
      {
        id: "event-reminders",
        label: "Event Reminders",
        description: "Reminders for events you've RSVPd to",
        enabled: true,
      },
    ],
  },
  {
    category: "Achievements",
    icon: Trophy,
    items: [
      { id: "badges", label: "New Badges", description: "When you earn a new badge", enabled: true },
      { id: "leaderboard", label: "Leaderboard Updates", description: "Weekly ranking changes", enabled: false },
      { id: "streak", label: "Streak Milestones", description: "Celebrate your learning streaks", enabled: true },
    ],
  },
]

export function NotificationSettings() {
  return (
    <div className="space-y-6">
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" /> Email Preferences
          </CardTitle>
          <CardDescription>Choose what emails you want to receive</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Marketing Emails</p>
              <p className="text-sm text-muted-foreground">News, tips, and promotional content</p>
            </div>
            <Switch />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Weekly Digest</p>
              <p className="text-sm text-muted-foreground">Summary of your weekly progress</p>
            </div>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>

      {notifications.map((section) => (
        <Card key={section.category} className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <section.icon className="h-5 w-5" /> {section.category}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {section.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor={item.id} className="font-medium text-foreground">
                    {item.label}
                  </Label>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <Switch id={item.id} defaultChecked={item.enabled} />
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <Button>Save Preferences</Button>
    </div>
  )
}
