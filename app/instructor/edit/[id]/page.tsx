import { AppShell } from "@/components/layout/app-shell"
import { CourseBuilder } from "@/components/instructor/course-builder"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

interface EditPageProps {
  // هذا هو التعريف الصحيح للـ props
  params: { id: string }
}

// FIX: الدالة يجب أن تكون async لحل مشكلة الـ Promise في Turbopack
export default async function EditCoursePage({ params }: EditPageProps) {
  // FIX: نستخدم await مع الـ any casting لقراءة الـ id بشكل آمن من الـ Promise
  const { id } = await (params as any); 
  const courseId = id;
  
  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
                <Link href="/instructor/dashboard"><ArrowLeft className="h-5 w-5" /></Link>
            </Button>
            <h1 className="text-2xl font-bold">Edit Course</h1>
        </div>
        
        {/* المكون الرئيسي للبناء */}
        {/* CourseBuilder هو Client Component، يتم تمرير الـ ID له */}
        <CourseBuilder courseId={courseId} />
        
      </div>
    </AppShell>
  )
}