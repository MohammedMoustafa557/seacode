"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

// Schema for form validation
const trackSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
});

type TrackFormData = z.infer<typeof trackSchema>;

interface Track {
  id: string;
  title: string;
  description: string | null;
  course_count: number;
}

export function TrackManagement() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchTracks = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("get_tracks_with_course_count");

    if (error) {
      console.error("Error fetching tracks:", error);
      setTracks([]);
    } else {
      setTracks(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTracks();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TrackFormData>({
    resolver: zodResolver(trackSchema),
  });

  const onSubmit = async (formData: TrackFormData) => {
    const { error } = await supabase.from("tracks").insert([
      {
        title: formData.title,
        description: formData.description,
      },
    ]);

    if (error) {
      console.error("Failed to create track:", error);
      // You can add a toast notification here for the error
    } else {
      setIsDialogOpen(false);
      reset();
      await fetchTracks(); // Refresh the list
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create New Track
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a New Learning Track</DialogTitle>
              <DialogDescription>
                Fill in the details below to create a new learning path for your students.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-4">
              <div>
                <Label htmlFor="title">Track Title</Label>
                <Input
                  id="title"
                  {...register("title")}
                  placeholder="e.g., Frontend Development Path"
                />
                {errors.title && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.title.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="A brief summary of what this track covers."
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create Track
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tracks.map((track) => (
          <Card key={track.id} className="flex flex-col">
            <CardHeader>
              <CardTitle>{track.title}</CardTitle>
              <CardDescription className="h-10 overflow-hidden text-ellipsis">
                {track.description || "No description provided."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <p className="text-sm font-semibold text-muted-foreground">
                {track.course_count}{" "}
                {track.course_count === 1 ? "Course" : "Courses"}
              </p>
            </CardContent>
            <CardFooter>
              <Button asChild className="w-full">
                <Link href={`/instructor/tracks/${track.id}`}>
                  Manage Track <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {!loading && tracks.length === 0 && (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
          <h3 className="text-lg font-semibold">No Tracks Found</h3>
          <p className="text-muted-foreground mt-1">
            Get started by creating your first learning track.
          </p>
        </div>
      )}
    </div>
  );
}
