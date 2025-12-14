"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus, BookPlus, Mail, Download, Settings, Shield } from "lucide-react"

const actions = [
  { label: "Add User", icon: UserPlus, href: "/admin/users/new" },
  { label: "New Course", icon: BookPlus, href: "/admin/courses/new" },
  { label: "Send Email", icon: Mail, href: "/admin/email" },
  { label: "Export Data", icon: Download, href: "/admin/export" },
  { label: "Settings", icon: Settings, href: "/admin/settings" },
  { label: "Security", icon: Shield, href: "/admin/security" },
]

export function QuickActions() {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground text-base">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              className="flex-col h-auto py-3 bg-transparent hover:bg-muted/50"
              asChild
            >
              <a href={action.href}>
                <action.icon className="h-5 w-5 mb-1" />
                <span className="text-xs">{action.label}</span>
              </a>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
