"use client"

import { useState } from "react"
import { CourseGrid } from "@/components/courses/course-grid"
import { CourseFilters } from "@/components/courses/course-filters"
import { CourseStats } from "@/components/courses/course-stats"

export function CoursesContent() {
  // 1. هنا مسموح استخدام State لأن الملف "use client"
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedLevel, setSelectedLevel] = useState("all")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Explore Courses</h1>
        <p className="text-muted-foreground">Discover new skills and advance your career</p>
      </div>

      {/* إحصائيات عامة */}
      <CourseStats />

      {/* شريط البحث والفلاتر */}
      <CourseFilters 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLevel={selectedLevel}
        setSelectedLevel={setSelectedLevel}
      />

      {/* شبكة الكورسات */}
      <CourseGrid 
        searchQuery={searchQuery}
        selectedLevel={selectedLevel}
      />
    </div>
  )
}