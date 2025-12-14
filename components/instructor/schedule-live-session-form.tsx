"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar, Video, Loader2 } from "lucide-react";

interface ScheduleLiveSessionFormProps {
  courseId: string;
  instructorId: string;
}

export function ScheduleLiveSessionForm({
  courseId,
  instructorId,
}: ScheduleLiveSessionFormProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !scheduledAt) {
      toast({
        title: "Missing Information",
        description: "Please provide a title and a scheduled date.",
        variant: "destructive",
      });
      return;
    }

    const scheduledDate = new Date(scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      toast({
        title: "Invalid Date",
        description:
          "The selected date and time is not valid. Please check it and try again.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    // Generate a unique meeting link using Jitsi
    const meetingRoomId = `sea-code-${courseId.substring(0, 8)}-${Date.now()}`;
    const meeting_link = `https://meet.jit.si/${meetingRoomId}`;

    const { error } = await supabase.from("live_sessions").insert({
      course_id: courseId,
      instructor_id: instructorId,
      title,
      description: description || null, // Send null if description is empty
      scheduled_at: scheduledDate.toISOString(),
      meeting_link,
    });

    setIsLoading(false);

    if (error) {
      console.error("Failed to schedule session:", error);
      console.error(
        "Failed to schedule session:",
        JSON.stringify(error, null, 2)
      );
      toast({
        title: "Error",
        description: "Could not schedule the live session. Please try again.",
        description:
          error.message || "Could not schedule the live session. Please try again.",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success!",
        description:
          "The live session has been scheduled and students have been notified.",
      });
      // Reset form
      setTitle("");
      setDescription("");
      setScheduledAt("");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5 text-primary" />
          Schedule a New Live Session
        </CardTitle>
        <CardDescription>
          Schedule a new live meeting for this course. All enrolled students
          will be notified.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Session Title</Label>
            <Input
              id="title"
              placeholder="e.g., Q&A Session for Module 3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="What will this session cover?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduledAt">Date and Time</Label>
            <Input
              id="scheduledAt"
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Calendar className="mr-2 h-4 w-4" />
            )}
            Schedule Session
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
