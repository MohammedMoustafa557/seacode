"use client";

import { useState, useEffect } from "react";
import {
  Upload,
  CheckCircle2,
  MessageSquare,
  Loader2,
  AlertCircle,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface AssignmentSubmissionProps {
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  assignmentDescription?: string;
}

export function AssignmentSubmission({
  courseId,
  lessonId,
  lessonTitle,
  assignmentDescription,
}: AssignmentSubmissionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<
    "pending" | "approved" | "rejected" | null
  >(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [projectUrl, setProjectUrl] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (!user || !lessonId) return;

    const controller = new AbortController();

    const checkSubmissionStatus = async () => {
      setIsLoadingStatus(true);
      try {
        const { data, error } = await supabase
          .from("submissions")
          .select("id, status")
          .eq("user_id", user.id)
          .eq("lesson_id", lessonId)
          .abortSignal(controller.signal) // Pass the abort signal to the query
          .single();

        if (error && error.code !== "PGRST116") {
          // PGRST116 = no rows found, which is not an error here
          // We also don't want to treat a user-initiated cancellation as an error
          if (error.name !== "AbortError") {
            throw error;
          }
        }

        if (data) {
          setSubmissionId(data.id);
          setSubmissionStatus(data.status as any);
        } else {
          setSubmissionStatus(null);
        }
      } catch (error: any) {
        const isAbortError =
          error.name === "AbortError" ||
          (error.message && error.message.includes("aborted"));

        // Don't log aborted requests as errors, as this is expected behavior
        if (!isAbortError) {
          console.error("Error checking submission status:", error);
          toast({
            variant: "destructive",
            title: "Error",
            description:
              "Could not check assignment status. " + (error?.message || ""),
          });
        }
      } finally {
        // Only update the loading state if the request wasn't cancelled
        if (!controller.signal.aborted) {
          setIsLoadingStatus(false);
        }
      }
    };

    checkSubmissionStatus();

    // Cleanup function: this runs when the component unmounts or dependencies change
    return () => {
      controller.abort();
    };
  }, [user, lessonId, toast]);
  const handleSubmit = async () => {
    if (!projectUrl) {
      toast({
        variant: "destructive",
        title: "Link required",
        description: "Please enter your project or code URL.",
      });
      return;
    }

    if (!user || !courseId || !lessonId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Missing required information to submit the assignment.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      let error;
      if (submissionId) {
        // This is a resubmission, so we UPDATE
        const { error: updateError } = await supabase
          .from("submissions")
          .update({
            file_url: projectUrl,
            status: "pending",
          })
          .eq("id", submissionId);
        error = updateError;
      } else {
        // This is a new submission, so we INSERT
        const { error: insertError } = await supabase
          .from("submissions")
          .insert([
            {
              user_id: user.id,
              course_id: courseId,
              lesson_id: lessonId,
              title: lessonTitle,
              file_url: projectUrl,
              status: "pending",
            },
          ]);
        error = insertError;
      }

      if (error) throw error;

      setSubmissionStatus("pending");
      setIsOpen(false);
      toast({
        title: "Assignment submitted!",
        description: "Your instructor will review it shortly.",
      });
    } catch (error: any) {
      console.error("Error during assignment submission:", error);
      const errorMessage =
        error?.message || "An unknown error occurred. Please try again.";
      toast({
        variant: "destructive",
        title: "Submission failed",
        description: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-between border-t border-border bg-secondary/30 px-6 py-3">
      <div className="flex items-center gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">
            Assignment: {lessonTitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isLoadingStatus ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-medium">Checking...</span>
          </div>
        ) : submissionStatus === "approved" ? (
          <div className="flex items-center gap-2 text-green-500">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-sm font-medium">Approved</span>
          </div>
        ) : submissionStatus === "pending" ? (
          <div className="flex items-center gap-2 text-yellow-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-medium">Pending Review</span>
          </div>
        ) : submissionStatus === "rejected" ? (
          <div className="flex items-center gap-2 text-red-500">
            <AlertCircle className="h-5 w-5" />
            <span className="text-sm font-medium">Changes Requested</span>
          </div>
        ) : (
          "" // No status yet, button will be shown below
        )}

        {/* Show submit button if not yet submitted, or if rejected */}
        {!submissionStatus || submissionStatus === "rejected" ? (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button disabled={isLoadingStatus}>
                <Upload className="mr-2 h-4 w-4" />
                {submissionStatus === "rejected"
                  ? "Resubmit"
                  : "Submit Assignment"}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Submit Your Assignment</DialogTitle>
                <DialogDescription>
                  Your code will be submitted for review. Please provide a link
                  to your solution (GitHub, Replit, or CodePen).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {submissionStatus === "rejected" && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Changes Requested</AlertTitle>
                    <AlertDescription>
                      Your previous submission was rejected. Please review the
                      requirements and submit again.
                    </AlertDescription>
                  </Alert>
                )}
                {/* حقل إدخال الرابط */}
                <div className="space-y-2">
                  <Label htmlFor="url">Project URL</Label>
                  <div className="relative">
                    <LinkIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="url"
                      placeholder="https://github.com/username/project"
                      className="pl-9"
                      value={projectUrl}
                      onChange={(e) => setProjectUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <h4 className="text-sm font-medium text-foreground">
                    Requirements:
                  </h4>
                  {assignmentDescription ? (
                    <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc pl-5">
                      {assignmentDescription
                        .split("\n")
                        .map(
                          (req, index) =>
                            req.trim() && (
                              <li key={index}>{req.replace(/^- /, "")}</li>
                            )
                        )}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      No specific requirements provided.
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Confirm Submission"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}

        <Button variant="outline" size="icon">
          <MessageSquare className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
