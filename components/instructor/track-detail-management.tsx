"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { Loader2, GripVertical, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Define types for our data
interface Course {
  id: string;
  title: string;
}

interface TrackCourse extends Course {
  order: number;
}

interface TrackDetails {
  id: string;
  title: string;
  description: string | null;
}

// A sub-component for the draggable course items
function SortableCourseItem({
  course,
  onRemove,
}: {
  course: TrackCourse;
  onRemove: (courseId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: course.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border bg-background p-3"
    >
      <button {...attributes} {...listeners} className="cursor-grab p-1">
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </button>
      <span className="flex-grow font-medium">{course.title}</span>
      <Button variant="ghost" size="icon" onClick={() => onRemove(course.id)}>
        <X className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

export function TrackDetailManagement({ trackId }: { trackId: string }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [track, setTrack] = useState<TrackDetails | null>(null);
  const [coursesInTrack, setCoursesInTrack] = useState<TrackCourse[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAddCourseDialogOpen, setIsAddCourseDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const sensors = useSensors(useSensor(PointerSensor));

  // Fetch all necessary data on component mount
  useEffect(() => {
    if (!user || !trackId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        // OPTIMIZATION: Fetch all data in parallel to speed up loading.
        const [trackResult, trackCoursesResult, allCoursesResult] =
          await Promise.all([
            supabase.from("tracks").select("*").eq("id", trackId).single(),
            supabase
              .from("track_courses")
              .select("order, courses(id, title)")
              .eq("track_id", trackId)
              .order("order"),
            supabase
              .from("courses")
              .select("id, title")
              .eq("instructor_id", user.id),
          ]);

        if (trackResult.error) throw trackResult.error;
        setTrack(trackResult.data);

        if (trackCoursesResult.error) throw trackCoursesResult.error;
        const coursesInTrack =
          trackCoursesResult.data?.map((tc: any) => ({
            id: tc.courses.id,
            title: tc.courses.title,
            order: tc.order,
          })) || [];
        setCoursesInTrack(coursesInTrack);

        if (allCoursesResult.error) throw allCoursesResult.error;
        const courseIdsInTrack = new Set(coursesInTrack.map((c) => c.id));
        const available =
          allCoursesResult.data?.filter((c) => !courseIdsInTrack.has(c.id)) ||
          [];
        setAvailableCourses(available);
      } catch (error: any) {
        console.error("Failed to fetch track details:", error);
        toast({
          variant: "destructive",
          title: "Failed to load data",
          description: error.message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, trackId]);

  // Handle adding a course to the track
  const handleAddCourse = async (course: Course) => {
    const newOrder = coursesInTrack.length + 1;
    const newCourseInTrack = { ...course, order: newOrder };

    // Optimistic UI update
    const originalCoursesInTrack = coursesInTrack;
    const originalAvailableCourses = availableCourses;
    setCoursesInTrack((prev) => [...prev, newCourseInTrack]);
    setAvailableCourses((prev) => prev.filter((c) => c.id !== course.id));

    // Close the dialog immediately for a better UX
    setIsAddCourseDialogOpen(false);
    setSearchTerm("");

    const { error } = await supabase.from("track_courses").insert({
      track_id: trackId,
      course_id: course.id,
      order: newOrder,
    });

    if (error) {
      console.error("Error adding course to track:", error);
      // Revert UI on failure
      setCoursesInTrack(originalCoursesInTrack);
      setAvailableCourses(originalAvailableCourses);
      toast({
        variant: "destructive",
        title: "Failed to Add Course",
        description: error.message,
      });
    } else {
      toast({
        title: "Course Added",
        description: `"${newCourseInTrack.title}" has been added to the track.`,
      });
    }
  };

  // Handle removing a course from the track
  const handleRemoveCourse = async (courseId: string) => {
    const courseToRemove = coursesInTrack.find((c) => c.id === courseId);
    if (!courseToRemove) return;

    // Optimistic UI update
    const originalCoursesInTrack = coursesInTrack;
    const originalAvailableCourses = availableCourses;
    setCoursesInTrack((prev) => prev.filter((c) => c.id !== courseId));
    setAvailableCourses((prev) => [
      ...prev,
      { id: courseToRemove.id, title: courseToRemove.title },
    ]);

    const { error } = await supabase
      .from("track_courses")
      .delete()
      .match({ track_id: trackId, course_id: courseId });

    if (error) {
      console.error("Error removing course from track:", error);
      // Revert UI on failure
      setCoursesInTrack(originalCoursesInTrack);
      setAvailableCourses(originalAvailableCourses);
      toast({
        variant: "destructive",
        title: "Failed to Remove Course",
        description: error.message,
      });
    } else {
      toast({
        title: "Course Removed",
        description: `"${courseToRemove.title}" has been removed from the track.`,
      });
    }
  };

  // Handle drag-and-drop reordering
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setCoursesInTrack((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  // Handle saving the new order
  const handleSaveChanges = async () => {
    setSaving(true);
    const updates = coursesInTrack.map((course, index) => ({
      track_id: trackId,
      course_id: course.id,
      order: index + 1,
    }));

    const { error } = await supabase.from("track_courses").upsert(updates);
    if (error) {
      console.error("Error saving order:", error);
      toast({
        variant: "destructive",
        title: "Failed to Save Order",
        description: error.message,
      });
    } else {
      toast({
        title: "Order Saved",
        description: "The new course order has been saved successfully.",
      });
    }
    setSaving(false);
  };

  // New filtered list for the dialog
  const filteredAvailableCourses = availableCourses.filter((course) =>
    course.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{track?.title}</h1>
        <p className="text-muted-foreground">{track?.description}</p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Track Content</h2>
        <div className="flex gap-2">
          {/* The "Add Course" Dialog Trigger */}
          <Dialog
            open={isAddCourseDialogOpen}
            onOpenChange={setIsAddCourseDialogOpen}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add Course
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Course to Track</DialogTitle>
                <DialogDescription>
                  Select a course from your available courses to add it to this
                  track.
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <Input
                  placeholder="Search for a course..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                  {filteredAvailableCourses.map((course) => (
                    <div
                      key={course.id}
                      className="flex items-center gap-2 rounded-md border bg-background p-3"
                    >
                      <span className="flex-grow font-medium">
                        {course.title}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddCourse(course)}
                      >
                        <Plus className="mr-2 h-4 w-4" /> Add
                      </Button>
                    </div>
                  ))}
                  {filteredAvailableCourses.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      {availableCourses.length === 0
                        ? "All your courses are in this track."
                        : "No courses match your search."}
                    </p>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Save Changes Button */}
          <Button onClick={handleSaveChanges} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* The new timeline/roadmap view */}
      <Card>
        <CardContent className="pt-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={coursesInTrack}
              strategy={verticalListSortingStrategy}
            >
              <div className="relative space-y-4">
                {/* The vertical line */}
                {coursesInTrack.length > 1 && (
                  <div className="absolute left-6 top-5 bottom-5 w-0.5 bg-border -z-10"></div>
                )}
                {coursesInTrack.map((course, index) => (
                  <div
                    key={course.id}
                    className="flex items-center gap-4 relative"
                  >
                    <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-lg flex-shrink-0">
                      {index + 1}
                    </div>
                    <div className="w-full">
                      <SortableCourseItem
                        course={course}
                        onRemove={handleRemoveCourse}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </SortableContext>
          </DndContext>
          {coursesInTrack.length === 0 && (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <h3 className="text-lg font-semibold">This Track is Empty</h3>
              <p className="text-muted-foreground mt-1">
                Click "Add Course" to start building your learning path.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
