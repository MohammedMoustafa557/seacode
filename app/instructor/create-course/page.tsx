import {AppShell} from "@/components/layout/app-shell" // ✅ Server Component
import { CreateCourseView } from "@/components/instructor/create-course-view" // ✅ Client Component

export default function CreateCoursePage() {
  return (
    <AppShell>
      <CreateCourseView />
    </AppShell>
  )
}