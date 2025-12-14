"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Video, Clock } from "lucide-react"
import { useEffect, useState } from "react"

export function UpcomingSession() {
  const [timeLeft, setTimeLeft] = useState({ hours: 2, minutes: 45, seconds: 30 })

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        let { hours, minutes, seconds } = prev
        if (seconds > 0) {
          seconds--
        } else if (minutes > 0) {
          minutes--
          seconds = 59
        } else if (hours > 0) {
          hours--
          minutes = 59
          seconds = 59
        }
        return { hours, minutes, seconds }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <Card className="border-primary/50 bg-gradient-to-br from-primary/10 to-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Video className="h-5 w-5 text-primary" />
          Upcoming Live Session
        </CardTitle>
      </CardHeader>
      <CardContent>
        <h3 className="font-semibold text-foreground">Advanced JavaScript Patterns</h3>
        <p className="text-sm text-muted-foreground">with Sarah Chen</p>

        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>Starts in</span>
        </div>

        <div className="mt-2 flex gap-2">
          {[
            { value: timeLeft.hours, label: "hrs" },
            { value: timeLeft.minutes, label: "min" },
            { value: timeLeft.seconds, label: "sec" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center rounded-lg bg-secondary px-3 py-2">
              <span className="font-mono text-xl font-bold text-foreground">{String(item.value).padStart(2, "0")}</span>
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>

        <Button className="mt-4 w-full">Join Stream</Button>
      </CardContent>
    </Card>
  )
}
