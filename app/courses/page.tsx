import { AppShell } from "@/components/layout/app-shell"
import { CoursesContent } from "@/components/courses/courses-content" 

// ❌ لا تضع "use client" هنا
export default function CoursesPage() {
  return (
    <AppShell>
      {/* AppShell (Server) بيحتوي CoursesContent (Client) بشكل صحيح */}
      <CoursesContent />
    </AppShell>
  )
}