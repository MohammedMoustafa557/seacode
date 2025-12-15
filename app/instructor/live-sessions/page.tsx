"use client"

import AppShell from "@/components/layout/app-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Construction } from "lucide-react"

export default function PlaceholderPage() {
  return (
    <AppShell>
      <div className="flex items-center justify-center h-[80vh]">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <Construction className="h-12 w-12 text-yellow-500" />
            </div>
            <CardTitle>Under Construction</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This feature is coming soon! We are working hard to build it.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}