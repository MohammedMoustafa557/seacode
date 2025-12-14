"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, SlidersHorizontal } from "lucide-react"

// نحافظ على الـ Props عشان الصفحة الأب (Parent) متضربش
interface CourseFiltersProps {
  searchQuery: string
  setSearchQuery: (query: string) => void
  selectedLevel: string
  setSelectedLevel: (level: string) => void
}

export function CourseFilters({ 
  searchQuery, 
  setSearchQuery, 
  selectedLevel, 
  setSelectedLevel 
}: CourseFiltersProps) {

  // قمت بتعديل الفلاتر لتناسب صفحة "Explore" (حسب المستوى)
  // عشان الداتابيز بتاعتنا فيها عمود 'level' مش 'status' للكورسات العامة
  const filters = [
    { id: "all", label: "All Levels" },
    { id: "beginner", label: "Beginner" },
    { id: "intermediate", label: "Intermediate" },
    { id: "advanced", label: "Advanced" },
  ]

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card p-4 rounded-lg border shadow-sm">
      {/* 1. أزرار الفلترة (التصميم الجديد) */}
      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Button
            key={filter.id}
            // بنربط الحالة (selectedLevel) عشان الزرار ينور لما نختاره
            variant={selectedLevel === filter.id ? "default" : "secondary"}
            size="sm"
            onClick={() => setSelectedLevel(filter.id)}
            className="transition-all"
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {/* 2. البحث والترتيب */}
      <div className="flex gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:flex-initial">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search courses..." 
            className="w-full pl-9 sm:w-64" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {/* قائمة ترتيب إضافية (شكل جمالي حالياً) */}
        <Select defaultValue="recent">
          <SelectTrigger className="w-[140px]">
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Newest</SelectItem>
            <SelectItem value="popular">Popular</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}