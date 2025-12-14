"use client"

import { ParentLayout } from "@/components/parent/parent-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { TrendingUp, Clock, Target, Award } from "lucide-react"

const weeklyProgress = [
  { day: "Mon", hours: 2.5, lessons: 3 },
  { day: "Tue", hours: 1.5, lessons: 2 },
  { day: "Wed", hours: 3, lessons: 4 },
  { day: "Thu", hours: 2, lessons: 3 },
  { day: "Fri", hours: 1, lessons: 1 },
  { day: "Sat", hours: 4, lessons: 5 },
  { day: "Sun", hours: 2.5, lessons: 3 },
]

const skillProgress = [
  { skill: "HTML", progress: 95, level: "Advanced" },
  { skill: "CSS", progress: 88, level: "Advanced" },
  { skill: "JavaScript", progress: 72, level: "Intermediate" },
  { skill: "React", progress: 45, level: "Beginner" },
  { skill: "Clean Code", progress: 30, level: "Beginner" },
]

const recentActivity = [
  { activity: "Completed React Components lesson", time: "2 hours ago", type: "lesson" },
  { activity: "Submitted Todo App assignment", time: "5 hours ago", type: "assignment" },
  { activity: "Earned 'CSS Master' badge", time: "Yesterday", type: "badge" },
  { activity: "Attended live Q&A session", time: "Yesterday", type: "session" },
  { activity: "Passed JavaScript Quiz with 92%", time: "2 days ago", type: "quiz" },
]

export default function ParentProgressPage() {
  return (
    <ParentLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Progress Tracking</h1>
            <p className="text-muted-foreground">Monitor Alex&apos;s learning journey in detail</p>
          </div>
          <Select defaultValue="week">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">16.5h</p>
                  <p className="text-xs text-muted-foreground">Study Time This Week</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                  <Target className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">21</p>
                  <p className="text-xs text-muted-foreground">Lessons Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                  <Award className="h-5 w-5 text-amber-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">12</p>
                  <p className="text-xs text-muted-foreground">Badges Earned</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10">
                  <TrendingUp className="h-5 w-5 text-cyan-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">85%</p>
                  <p className="text-xs text-muted-foreground">Avg. Quiz Score</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Weekly Study Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f2744", border: "1px solid #1e3a5f", borderRadius: "8px" }}
                      labelStyle={{ color: "#e2e8f0" }}
                    />
                    <Line type="monotone" dataKey="hours" stroke="#06b6d4" strokeWidth={2} dot={{ fill: "#06b6d4" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Skill Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {skillProgress.map((skill) => (
                  <div key={skill.skill} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">{skill.skill}</span>
                      <Badge variant="secondary" className="text-xs">
                        {skill.level}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <Progress value={skill.progress} className="h-2 flex-1" />
                      <span className="text-sm text-muted-foreground w-10">{skill.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.map((item, index) => (
                <div key={index} className="flex items-center gap-4 p-3 rounded-lg bg-muted/30">
                  <div
                    className={`h-2 w-2 rounded-full ${
                      item.type === "lesson"
                        ? "bg-cyan-500"
                        : item.type === "assignment"
                          ? "bg-green-500"
                          : item.type === "badge"
                            ? "bg-amber-500"
                            : item.type === "session"
                              ? "bg-purple-500"
                              : "bg-blue-500"
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{item.activity}</p>
                    <p className="text-xs text-muted-foreground">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </ParentLayout>
  )
}
