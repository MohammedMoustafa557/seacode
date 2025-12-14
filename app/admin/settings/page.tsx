import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import {AdminSettingsView}  from "@/components/settings/settings-view" // ✅ Client Component

export default function AdminSettingsPage() {
  return (
    <AppShell>
      <AdminSettingsView />
    </AppShell>
  )
}