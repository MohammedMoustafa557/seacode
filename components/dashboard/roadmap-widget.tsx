"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Lock, PlayCircle, Map } from "lucide-react";

interface RoadmapCourse {
  id: string;
  title: string;
  is_completed: boolean;
  is_unlocked: boolean;
}

export function RoadmapWidget({ userId }: { userId: string }) {
  const [trackTitle, setTrackTitle] = useState<string>("");
  const [roadmap, setRoadmap] = useState<RoadmapCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchRoadmap = async () => {
      // Step 1: Find a course the user is enrolled in.
      const { data: enrollment, error: enrollmentError } = await supabase
        .from("enrollments")
        .select("course_id") // Get the course_id from an enrollment
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle();

      if (enrollmentError || !enrollment?.course_id) {
        if (enrollmentError)
          console.error(
            "Error fetching enrollment for roadmap:",
            enrollmentError
          );
        setLoading(false);
        return;
      }

      // OPTIMIZATION: In a single query, get the track and all its courses,
      // and also get all the courses the user has completed.
      const { data: track, error: trackError } = await supabase
        .rpc("get_user_roadmap", {
          p_user_id: userId,
          p_course_id: enrollment.course_id,
        })
        .maybeSingle();

      if (trackError || !track) {
        if (trackError)
          console.error("Error fetching roadmap data:", trackError);
        setLoading(false);
        return;
      }

      setTrackTitle(track.title);

      const completedCourseIds = new Set(track.completed_courses || []);

      // Sort the courses based on the 'order' field.
      const sortedCourses = (track.courses as any[]).sort(
        (a: any, b: any) => a.order - b.order
      );

      // Build the final roadmap data structure.
      let previousCourseCompleted = true;
      const finalRoadmap = sortedCourses.map((course: any) => {
        const is_completed = completedCourseIds.has(course.id);
        const is_unlocked = previousCourseCompleted;
        if (!is_completed) previousCourseCompleted = false;
        return {
          id: course.id,
          title: course.title,
          is_completed,
          is_unlocked,
        };
      });

      setRoadmap(finalRoadmap);
      setLoading(false);
    };

    fetchRoadmap();
  }, [userId]);

  const renderStatusIcon = (course: RoadmapCourse) => {
    const baseClasses =
      "flex h-8 w-8 items-center justify-center rounded-full flex-shrink-0";
    if (course.is_completed) {
      return (
        <div className={`${baseClasses} bg-green-500 text-white`}>
          <Check className="h-5 w-5" />
        </div>
      );
    }
    if (course.is_unlocked) {
      return (
        <div className={`${baseClasses} bg-primary text-primary-foreground`}>
          <PlayCircle className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div className={`${baseClasses} bg-muted text-muted-foreground`}>
        <Lock className="h-5 w-5" />
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Map className="h-5 w-5 text-primary" />
          Your Learning Roadmap
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading && <p>Loading roadmap...</p>}
        {!loading && roadmap.length === 0 && (
          <p className="text-muted-foreground">
            No roadmap found. Enroll in a track to begin.
          </p>
        )}
        {!loading && roadmap.length > 0 && (
          <>
            <p className="font-semibold mb-4">{trackTitle}</p>
            <div className="relative space-y-2">
              <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-border -z-10"></div>
              {roadmap.map((course) => (
                <div key={course.id} className="flex items-center gap-4">
                  {renderStatusIcon(course)}
                  <p
                    className={`font-medium ${
                      course.is_unlocked
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {course.title}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
