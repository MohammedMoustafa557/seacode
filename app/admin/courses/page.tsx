import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import { AdminCoursesView } from "@/components/admin/courses-view" // ✅ Client Component

export default function AdminCoursesPage() {
  return (
    <AppShell>
      <AdminCoursesView />
    </AppShell>
  )
}