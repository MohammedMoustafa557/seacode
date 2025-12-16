"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import {
  Loader2,
  ArrowLeft,
  User,
  Book,
  FileText,
  Link as LinkIcon,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";

// ✅ 1. تعديل الانترفيس عشان يقبل مصفوفة أو أوبجكت
interface ProfileData {
  full_name: string;
  email: string;
}

interface Submission {
  id: string;
  submitted_at: string;
  file_url: string;
  status: "pending" | "approved" | "rejected";
  courses: {
    title: string;
  };
  title: string;
  // هنا التريك: بنقوله ممكن تيجي مصفوفة وممكن تيجي أوبجكت
  profiles: ProfileData | ProfileData[]; 
}

export default function SubmissionReviewPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (user && user.role !== "instructor" && user.role !== "admin") {
      // router.push("/dashboard"); 
    }
  }, [user, router]);

  useEffect(() => {
    const fetchSubmission = async () => {
      if (!id) return;

      const controller = new AbortController();
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("submissions")
          .select(
            `
            id,
            submitted_at,
            file_url,
            status,
            title, 
            courses!submissions_course_id_fkey ( title ),
            profiles!submissions_user_id_fkey ( full_name, email )
          `
          )
          .eq("id", id)
          .abortSignal(controller.signal)
          .single();

        if (error) throw error;

        setSubmission(data as unknown as Submission); // Cast آمن
      } catch (error: any) {
        if (error.name !== "AbortError") {
          console.error("Error fetching submission:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSubmission();
  }, [id, toast]);

  const handleUpdateStatus = async (newStatus: "approved" | "rejected") => {
    setIsUpdating(true);
    try {
      const { data: updatedSubmission, error } = await supabase
        .from("submissions")
        .update({ status: newStatus })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      setSubmission((prev) => prev ? { ...prev, status: newStatus } : null);

      toast({
        title: "Status Updated",
        description: `Submission has been marked as ${newStatus}.`,
      });
      
      if (newStatus === 'approved') {
          setTimeout(() => router.push('/instructor/dashboard'), 1000);
      }

    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update the submission status.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  // ✅ 2. دالة مساعدة لاستخراج بيانات الطالب بأمان سواء كانت مصفوفة أو أوبجكت
  const getProfile = () => {
    if (!submission?.profiles) return { full_name: "Unknown", email: "" };
    
    if (Array.isArray(submission.profiles)) {
        return submission.profiles[0] || { full_name: "Unknown", email: "" };
    }
    return submission.profiles;
  };
  
  // بنستخدم الدالة هنا
  const profile = getProfile();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="flex h-screen items-center justify-center text-center">
        <div>
          <h2 className="text-2xl font-bold">Submission Not Found</h2>
          <Button asChild className="mt-4">
            <Link href="/instructor/dashboard">Back to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="mb-6">
        <Button variant="ghost" asChild>
          <Link href="/instructor/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">Assignment Review</CardTitle>
              <CardDescription>
                Submitted on{" "}
                {new Date(submission.submitted_at).toLocaleDateString()}
              </CardDescription>
            </div>
            <Badge
              variant={
                submission.status === "approved"
                  ? "default"
                  : submission.status === "rejected"
                  ? "destructive"
                  : "secondary"
              }
              className="capitalize"
            >
              {submission.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <h3 className="font-semibold flex items-center text-muted-foreground">
                <User className="w-4 h-4 mr-2" /> Student
              </h3>
              {/* ✅ استخدام المتغير الآمن profile */}
              <p>
                {profile.full_name} <br/>
                <span className="text-xs text-muted-foreground">{profile.email}</span>
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold flex items-center text-muted-foreground">
                <Book className="w-4 h-4 mr-2" /> Course
              </h3>
              {/* نفس الفكرة للكورسات لو واجهت نفس المشكلة */}
              <p>{Array.isArray(submission.courses) ? submission.courses[0]?.title : submission.courses?.title || "N/A"}</p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold flex items-center text-muted-foreground">
                <FileText className="w-4 h-4 mr-2" /> Assignment
              </h3>
              <p>{submission.title || "Assignment"}</p>
            </div>
          </div>

          <div className="space-y-2 p-4 bg-muted/50 rounded-lg border">
            <h3 className="font-semibold flex items-center text-muted-foreground">
              <LinkIcon className="w-4 h-4 mr-2" /> Submitted Link
            </h3>
            <a
              href={submission.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline break-all font-mono text-sm"
            >
              {submission.file_url}
            </a>
          </div>

          <div className="border-t pt-6 flex justify-end gap-3">
            <Button
              variant="destructive"
              onClick={() => handleUpdateStatus("rejected")}
              disabled={isUpdating || submission.status === "rejected"}
            >
              {isUpdating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <X className="mr-2 h-4 w-4" />
              )}
              Request Changes
            </Button>
            <Button
              onClick={() => handleUpdateStatus("approved")}
              disabled={isUpdating || submission.status === "approved"}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isUpdating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-2 h-4 w-4" />
              )}
              Approve Submission
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}