"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { Loader2, Video } from "lucide-react";
import { InstructorUpcomingSessionsCard } from "@/components/instructor/upcoming-sessions-card";
import { InstructorStats } from "@/components/instructor/instructor-stats";
import { InstructorCourses } from "@/components/instructor/instructor-courses";
import { RecentSubmissions } from "@/components/instructor/recent-submissions";
import { ScheduleLiveSessionForm } from "@/components/instructor/schedule-live-session-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface Course {
  id: string;
  title: string;
}

export function InstructorDashboardView() {
  const { user, isLoading } = useAuth(); // استخدام isLoading من الكونتكست

  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    totalRevenue: 0,
    rating: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  useEffect(() => {
    // 1. لو لسه بنحمل بيانات اليوزر، منعملش حاجة
    if (isLoading) return;
    
    // 2. لو التحميل خلص ومفيش يوزر (حالة نادرة لأن الـ AppShell بيعمل Redirect)، نخرج
    if (!user) {
        setLoadingStats(false);
        return;
    }

    async function fetchDashboardData() {
      try {
        const { data: coursesData, error } = await supabase
          .from("courses")
          .select("id, title, price, total_students, rating")
          .eq("instructor_id", user!.id); // استخدام ! لأننا متأكدين من وجود اليوزر

        if (error) throw error;

        if (coursesData) {
          setCourses(coursesData);
          const totalStudents = coursesData.reduce(
            (acc, c) => acc + (c.total_students || 0),
            0
          );
          const totalRevenue = coursesData.reduce(
            (acc, c) => acc + (c.price || 0) * (c.total_students || 0),
            0
          );
          const avgRating =
            coursesData.length > 0
              ? coursesData.reduce((acc, c) => acc + (c.rating || 0), 0) /
                coursesData.length
              : 0;

          setStats({
            totalCourses: coursesData.length,
            totalStudents,
            totalRevenue,
            rating: avgRating,
          });
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoadingStats(false);
      }
    }

    fetchDashboardData();
  }, [user, isLoading]); // الاعتماديات السليمة

  // عرض شاشة التحميل فقط لو الكونتكست أو البيانات لسه بتحمل
  if (isLoading || loadingStats) {
    return (
      <div className="flex h-full items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Instructor Dashboard
        </h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.name?.split(" ")[0] || "Instructor"}! Here&apos;s
          your teaching overview.
        </p>
      </div>

      <InstructorStats stats={stats} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* ✅ التعديل هنا: تمرير ID مباشرة بدون شرط && */}
          <InstructorCourses instructorId={user!.id} />
          {/* <RecentSubmissions instructorId={user!.id} /> */}
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5 text-primary" />
                Schedule a Session
              </CardTitle>
              <CardDescription>
                Select a course to schedule a new live session.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select onValueChange={(value) => setSelectedCourseId(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a course..." />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedCourseId && user && (
                <ScheduleLiveSessionForm
                  courseId={selectedCourseId}
                  instructorId={user.id}
                />
              )}
            </CardContent>
          </Card>
          <InstructorUpcomingSessionsCard />
          <RecentSubmissions instructorId={user!.id} />
        </div>
      </div>
    </div>
  );
}