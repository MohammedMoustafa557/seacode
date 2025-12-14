import { AppShell } from "@/components/layout/app-shell"; // ✅ Server Component
import { InstructorDashboardView } from "@/components/instructor/dashboard-view"; // ✅ Client Component

export default function InstructorDashboardPage() {
  return (
    <AppShell>
      <InstructorDashboardView />
    </AppShell>
  );
}