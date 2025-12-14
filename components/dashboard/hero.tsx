"use client"

import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/contexts/auth-context"

export function DashboardHero() {
  const { user } = useAuth()

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/20 via-accent/10 to-primary/5 p-6">
      <div className="relative z-10">
        <Badge variant="secondary" className="mb-2">
          {user?.level || "Beginner"}
        </Badge>
        <h1 className="text-2xl font-bold text-foreground">Welcome back, {user?.name?.split(" ")[0] || "Student"}!</h1>
        <p className="mt-1 text-muted-foreground">
          {user?.xp && user.xp > 2000
            ? "You're making great progress. Keep up the momentum!"
            : "Ready to start your coding journey? Let's dive in!"}
        </p>
      </div>
      <div className="absolute right-0 top-0 h-full w-1/3 opacity-10">
        <svg viewBox="0 0 200 200" className="h-full w-full">
          <path fill="currentColor" d="M0,100 Q50,50 100,100 T200,100 L200,200 L0,200 Z" className="text-primary" />
        </svg>
      </div>
    </div>
  )
}
