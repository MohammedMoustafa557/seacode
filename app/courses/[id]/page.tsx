import { AppShell } from "@/components/layout/app-shell"
import { CourseHeader } from "@/components/courses/course-header"
import { CourseCurriculum } from "@/components/courses/course-curriculum"
import { CourseInstructor } from "@/components/courses/course-instructor"
import { CourseProgress } from "@/components/courses/course-progress"

interface CoursePageProps {
  params: Promise<{ id: string }>
}

const courseData = {
  "javascript-essentials": {
    id: "javascript-essentials",
    title: "JavaScript Essentials",
    description:
      "Master core JavaScript concepts from variables to async programming. This comprehensive course covers ES6+ features, DOM manipulation, and real-world coding patterns.",
    image: "/javascript-code-dark-theme.jpg",
    duration: "12 hours",
    lessons: 48,
    students: 1560,
    level: "Intermediate",
    progress: 75,
    rating: 4.8,
    instructor: {
      name: "Sarah Chen",
      avatar: "/female-developer-instructor.jpg",
      role: "Senior Frontend Engineer",
      bio: "10+ years of experience building web applications at top tech companies.",
    },
    modules: [
      {
        title: "Introduction to JavaScript",
        lessons: [
          { title: "What is JavaScript?", duration: "8 min", completed: true, type: "video" },
          { title: "Setting Up Your Environment", duration: "12 min", completed: true, type: "video" },
          { title: "Your First Script", duration: "15 min", completed: true, type: "video" },
          { title: "Module Quiz", duration: "5 min", completed: true, type: "quiz" },
        ],
      },
      {
        title: "Variables & Data Types",
        lessons: [
          { title: "let, const, and var", duration: "10 min", completed: true, type: "video" },
          { title: "Strings and Numbers", duration: "14 min", completed: true, type: "video" },
          { title: "Arrays and Objects", duration: "20 min", completed: true, type: "video" },
          { title: "Practice: Data Manipulation", duration: "25 min", completed: true, type: "practice" },
        ],
      },
      {
        title: "Functions & Scope",
        lessons: [
          { title: "Function Declarations", duration: "12 min", completed: true, type: "video" },
          { title: "Arrow Functions", duration: "10 min", completed: true, type: "video" },
          { title: "Closures Explained", duration: "18 min", completed: false, type: "video" },
          { title: "Module Quiz", duration: "8 min", completed: false, type: "quiz" },
        ],
      },
      {
        title: "DOM Manipulation",
        lessons: [
          { title: "Selecting Elements", duration: "14 min", completed: false, type: "video" },
          { title: "Events and Listeners", duration: "16 min", completed: false, type: "video" },
          { title: "Building Interactive UI", duration: "22 min", completed: false, type: "video" },
          { title: "Project: Todo App", duration: "45 min", completed: false, type: "project" },
        ],
      },
      {
        title: "Async JavaScript",
        lessons: [
          { title: "Callbacks and Promises", duration: "20 min", completed: false, type: "video" },
          { title: "async/await", duration: "15 min", completed: false, type: "video" },
          { title: "Fetching Data", duration: "18 min", completed: false, type: "video" },
          { title: "Final Project", duration: "60 min", completed: false, type: "project" },
        ],
      },
    ],
  },
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { id } = await params
  const course = courseData[id as keyof typeof courseData] || courseData["javascript-essentials"]

  return (
    <AppShell>
      <div className="space-y-6">
        <CourseHeader course={course} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <CourseCurriculum modules={course.modules} />
          </div>

          <div className="space-y-6">
            <CourseProgress course={course} />
            <CourseInstructor instructor={course.instructor} />
          </div>
        </div>
      </div>
    </AppShell>
  )
}
