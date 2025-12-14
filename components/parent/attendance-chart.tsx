"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"

const attendanceData = [
  { week: "Week 1", attended: 4, total: 5 },
  { week: "Week 2", attended: 5, total: 5 },
  { week: "Week 3", attended: 3, total: 5 },
  { week: "Week 4", attended: 5, total: 5 },
  { week: "Week 5", attended: 4, total: 5 },
  { week: "Week 6", attended: 5, total: 5 },
]

export function AttendanceChart() {
  const attendanceRate = Math.round(
    (attendanceData.reduce((acc, d) => acc + d.attended, 0) / attendanceData.reduce((acc, d) => acc + d.total, 0)) *
      100,
  )

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Live Session Attendance</CardTitle>
          <span className="text-2xl font-bold text-primary">{attendanceRate}%</span>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={attendanceData}>
            <XAxis
              dataKey="week"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, 5]}
              ticks={[0, 1, 2, 3, 4, 5]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar dataKey="attended" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Sessions Attended" />
          </BarChart>
        </ResponsiveContainer>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Attended {attendanceData.reduce((acc, d) => acc + d.attended, 0)} of{" "}
          {attendanceData.reduce((acc, d) => acc + d.total, 0)} live sessions
        </p>
      </CardContent>
    </Card>
  )
}
