"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"
import { supabase } from "@/lib/supabase"
// ❌ أزلنا AppShell من هنا لتجنب خطأ الـ Build
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Filter, Mail, MessageSquare } from "lucide-react"

interface StudentData {
  id: string
  name: string
  email: string
  course: string
  progress: number
  grade: string
  joinedAt: string
  avatar: string | null
}

export function InstructorStudentsView() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentData[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [courseFilter, setCourseFilter] = useState("all")
  const [uniqueCourses, setUniqueCourses] = useState<string[]>([])

  useEffect(() => {
    async function fetchStudents() {
      if (!user) return
      setLoading(true)

      try {
        // 1. التعديل الجوهري: الربط مع جدول profiles بدلاً من users
        const { data, error } = await supabase
          .from('enrollments')
          .select(`
            progress,
            started_at,
            user:profiles!inner (id, full_name, email, avatar_url),
            course:courses!inner (id, title, instructor_id)
          `)
          .eq('course.instructor_id', user.id)
          .eq('status', 'active')

        if (error) throw error

        const formattedStudents: StudentData[] = data.map((item: any) => ({
          id: item.user.id,
          // استخدام full_name من جدول profiles
          name: item.user.full_name || "Unknown Student",
          email: item.user.email,
          course: item.course.title,
          progress: item.progress || 0,
          grade: item.progress >= 90 ? "A" : item.progress >= 75 ? "B" : item.progress >= 50 ? "C" : "D",
          joinedAt: new Date(item.started_at).toLocaleDateString(),
          // التأكد من وجود رابط الصورة
          avatar: item.user.avatar_url 
        }))

        setStudents(formattedStudents)
        
        const courses = Array.from(new Set(formattedStudents.map(s => s.course)))
        setUniqueCourses(courses as string[])

      } catch (error: any) {
        console.error("Error fetching students:", error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchStudents()
  }, [user])

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCourse = courseFilter === "all" || student.course === courseFilter
    return matchesSearch && matchesCourse
  })

  const getInitials = (name: string) => {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Students</h1>
        <p className="text-muted-foreground">Track and manage your enrolled students</p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="w-48">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                {uniqueCourses.map(courseName => (
                  <SelectItem key={courseName} value={courseName}>{courseName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No students found matching your criteria.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>Student</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Joined Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student, idx) => (
                  <TableRow key={`${student.id}-${idx}`} className="border-border hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={student.avatar || "/placeholder.svg"} />
                          <AvatarFallback>{getInitials(student.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-foreground">{student.name}</p>
                          <p className="text-xs text-muted-foreground">{student.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-medium text-sm">{student.course}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 w-32">
                        <Progress value={student.progress} className="h-1.5" />
                        <span className="text-xs text-muted-foreground">{student.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`border-0 ${
                        student.grade === 'A' ? 'bg-green-500/10 text-green-500' :
                        student.grade === 'B' ? 'bg-blue-500/10 text-blue-500' :
                        'bg-yellow-500/10 text-yellow-500'
                      }`}>
                        {student.grade}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{student.joinedAt}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary">
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary">
                          <Mail className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}