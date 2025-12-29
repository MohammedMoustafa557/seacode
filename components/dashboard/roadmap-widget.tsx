"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Lock, PlayCircle, Map, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface RoadmapItem {
  id: string;
  label: string;      // اسم الكورس
  description: string;
  status: "completed" | "current" | "locked";
}

export function RoadmapWidget({ userId }: { userId: string }) {
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchRoadmap = async () => {
      setLoading(true);
        const { data, error } = await supabase
            .rpc("get_roadmap_for_user");
      if (error) {
        console.error("Error fetching roadmap:", error);
      } else {
        setRoadmap(data || []);
      }
      setLoading(false);
    };

    fetchRoadmap();
  }, [userId]);

  const renderStatusIcon = (status: string) => {
    const baseClasses =
        "flex h-8 w-8 items-center justify-center rounded-full flex-shrink-0 transition-all";

    if (status === "completed") {
      return (
          <div className={`${baseClasses} bg-green-500 text-white shadow-sm`}>
            <Check className="h-5 w-5" />
          </div>
      );
    }
    if (status === "current") {
      return (
          <div className={`${baseClasses} bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/20 animate-pulse`}>
            <PlayCircle className="h-5 w-5" />
          </div>
      );
    }
    // Locked
    return (
        <div className={`${baseClasses} bg-muted text-muted-foreground`}>
          <Lock className="h-4 w-4" />
        </div>
    );
  };

  return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Map className="h-5 w-5 text-primary" />
            Your Learning Roadmap
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
          )}

          {!loading && roadmap.length === 0 && (
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-4">
                  You are not enrolled in any track yet.
                </p>
                <Button variant="outline" asChild>
                  <Link href="/tracks">Explore Tracks</Link>
                </Button>
              </div>
          )}

          {!loading && roadmap.length > 0 && (
              <div className="relative space-y-0 pl-2">
                {/* خط الاتصال الرأسي */}
                <div className="absolute left-[1.35rem] top-4 bottom-4 w-0.5 bg-border -z-10" />

                {roadmap.map((course, index) => (
                    <div
                        key={course.id}
                        className={`flex items-center gap-4 py-3 ${
                            course.status === 'locked' ? 'opacity-60' : 'opacity-100'
                        }`}
                    >
                      {renderStatusIcon(course.status)}

                      <div className="flex-1 min-w-0">
                        {course.status !== 'locked' ? (
                            <Link href={`/classroom/${course.id}`} className="hover:underline block">
                              <p className="font-semibold text-sm truncate text-foreground">
                                {course.label}
                              </p>
                            </Link>
                        ) : (
                            <p className="font-medium text-sm truncate text-muted-foreground cursor-not-allowed">
                              {course.label}
                            </p>
                        )}

                        {/* عرض حالة بسيطة */}
                        <p className="text-xs text-muted-foreground truncate">
                          {course.status === 'current' ? 'Start Learning' :
                              course.status === 'completed' ? 'Completed' : 'Locked'}
                        </p>
                      </div>
                    </div>
                ))}
              </div>
          )}
        </CardContent>
      </Card>
  );
}