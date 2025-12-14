import { ParentLayout } from "@/components/parent/parent-layout"
import { ChildOverview } from "@/components/parent/child-overview"
import { AttendanceChart } from "@/components/parent/attendance-chart"
import { GradesTable } from "@/components/parent/grades-table"
import { ParentNotifications } from "@/components/parent/parent-notifications"

export default function ParentDashboardPage() {
  return (
    <ParentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Parent Dashboard</h1>
          <p className="text-muted-foreground">Monitor your child&apos;s learning progress</p>
        </div>

        <ChildOverview />

        <div className="grid gap-6 lg:grid-cols-2">
          <AttendanceChart />
          <ParentNotifications />
        </div>

        <GradesTable />
      </div>
    </ParentLayout>
  )
}
