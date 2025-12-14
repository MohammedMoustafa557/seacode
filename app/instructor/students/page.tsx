import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import { InstructorStudentsView } from "@/components/instructor/students-view" // ✅ Client Component

export default function InstructorStudentsPage() {
  return (
    <AppShell>
      <InstructorStudentsView />
    </AppShell>
  )
}