"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react"

const alerts = [
  { type: "success", message: "Payment gateway connected successfully", time: "5 min ago" },
  { type: "warning", message: "Server load at 75% capacity", time: "1 hour ago" },
  { type: "info", message: "New course submission pending review", time: "2 hours ago" },
  { type: "error", message: "Failed login attempts detected", time: "3 hours ago" },
]

const alertIcons = {
  success: CheckCircle,
  warning: AlertTriangle,
  info: Info,
  error: XCircle,
}

const alertColors = {
  success: "text-green-500",
  warning: "text-amber-500",
  info: "text-blue-500",
  error: "text-red-500",
}

export function SystemAlerts() {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground text-base">System Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert, index) => {
            const Icon = alertIcons[alert.type as keyof typeof alertIcons]
            return (
              <div key={index} className="flex gap-3 p-2 rounded-lg bg-muted/30">
                <Icon
                  className={`h-4 w-4 mt-0.5 flex-shrink-0 ${alertColors[alert.type as keyof typeof alertColors]}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">{alert.time}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
