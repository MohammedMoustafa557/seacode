"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Book } from "lucide-react";

interface EnrolledCourse {
  id: string;
  courses: {
    id: string;
    title: string;
    thumbnail_url: string;
  };
  progress: number;
}

export function ActiveCourses({ userId }: { userId: string }) {
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchActiveCourses = async () => {
      const { data: enrollments, error } = await supabase
        .from("enrollments")
        .select(`id, courses (id, title, thumbnail_url)`)
        .eq("user_id", userId)
        .eq("status", "in_progress");

      if (error) {
        console.error("Error fetching active courses:", error);
        setLoading(false);
        return;
      }

      const coursesWithProgress = await Promise.all(
        enrollments.map(async (enrollment) => {
          // Fetch completed lessons and total lessons in parallel for efficiency
          const [completedLessons, totalLessons] = await Promise.all([
            supabase
              .from("lesson_completions")
              .select("id", { count: "exact", head: true })
              .eq("user_id", userId)
              .eq("course_id", enrollment.courses.id),
            supabase
              .from("lessons") // Assuming your lessons table is named 'lessons'
              .select("id", { count: "exact", head: true })
              .eq("course_id", enrollment.courses.id),
          ]);

          const total = totalLessons.count || 1; // Avoid division by zero
          const completed = completedLessons.count || 0;
          const progress = Math.round((completed / total) * 100);
          return { ...enrollment, progress };
        })
      );

      setCourses(coursesWithProgress);
      setLoading(false);
    };

    fetchActiveCourses();
  }, [userId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Book className="h-5 w-5 text-primary" />
          Continue Learning
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading && <p>Loading courses...</p>}
        {!loading && courses.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            You have no active courses.
          </p>
        )}
        {!loading && courses.length > 0 && (
          <div className="space-y-6">
            {courses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <img
                  src={course.courses.thumbnail_url || "/placeholder.svg"}
                  alt={course.courses.title}
                  className="w-full sm:w-32 rounded-md aspect-video object-cover"
                />
                <div className="flex-1 w-full">
                  <h3 className="font-semibold">{course.courses.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Progress value={course.progress} className="w-full" />
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {course.progress}%
                    </span>
                  </div>
                </div>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="w-full sm:w-auto"
                >
                  <Link href={`/courses/${course.courses.id}`}>
                    Continue <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
