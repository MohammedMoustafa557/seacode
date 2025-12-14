import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import { InstructorSettingsView } from "@/components/instructor/instructor-settings-view" // ✅ Client Component

export default function InstructorSettingsPage() {
  return (
    <AppShell>
      <InstructorSettingsView />
    </AppShell>
  )
}