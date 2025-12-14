import { AppShell } from "@/components/layout/app-shell"
import { RoadmapPath } from "@/components/roadmap/roadmap-path"

export default function RoadmapPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Your Learning Journey</h1>
          <p className="text-muted-foreground">Follow the path to become a Full-Stack Developer</p>
        </div>
        <RoadmapPath />
      </div>
    </AppShell>
  )
}
