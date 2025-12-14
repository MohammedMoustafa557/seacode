import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import { AdminAnalyticsView } from "@/components/admin/analytics-view" // ✅ Client Component

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AdminAnalyticsView />
    </AppShell>
  )
}