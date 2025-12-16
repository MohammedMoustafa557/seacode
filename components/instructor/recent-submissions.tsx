"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function RecentSubmissions({ instructorId }: { instructorId: string }) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // 1. دالة لجلب البيانات الأولية
  const fetchSubmissions = async () => {
    try {
      // لاحظ: استخدمنا .maybeSingle() أو .select() عادي، المهم الاسم يكون صح
      const { data, error } = await supabase
        .from("submissions")
        .select(
          `
            id, title, status, submitted_at, grade,
            user:profiles!submissions_user_id_fkey(full_name, avatar_url),
            course:courses!submissions_course_id_fkey(title)
        `
        )
        .eq("status", "pending")
        .order("submitted_at", { ascending: false })
        .limit(10);

      if (data) setSubmissions(data);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // 2. دالة لجلب تفاصيل تسليم واحد (لما ييجي إشعار جديد)
  const fetchSingleSubmission = async (id: string) => {
    const { data } = await supabase
      .from("submissions")
      .select(
        `
          id, title, status, submitted_at, grade,
          user:profiles!submissions_user_id_fkey(full_name, avatar_url),
          course:courses!submissions_course_id_fkey(title)
      `
      )
      .eq("id", id)
      .single();
    return data;
  };

  useEffect(() => {
    if (!instructorId) return;

    // جلب البيانات أول مرة
    fetchSubmissions();

    // 3. الاشتراك في التحديثات اللحظية (Realtime) ⚡
    const channel = supabase
      .channel("realtime-submissions")
      .on(
        "postgres_changes",
        {
          event: "*", // اسمع لكل الأحداث (إضافة، تعديل، حذف)
          schema: "public",
          table: "submissions",
        },
        async (payload) => {
          console.log("🔔 Realtime change received:", payload);

          if (payload.eventType === "INSERT") {
            // طالب سلم واجب جديد -> هاته وضيفه في الأول
            const newSubmission = await fetchSingleSubmission(payload.new.id);
            if (newSubmission) {
              setSubmissions((prev) => [newSubmission, ...prev]);

              // طلع رسالة حلوة للمدرب
              toast({
                title: "New Submission! 🎉",
                description: `${
                  newSubmission.user?.[0]?.full_name || "A student"
                } just submitted an assignment.`,
              });
            }
          } else if (payload.eventType === "UPDATE") {
            // لو الواجب اتصحح (مبقاش pending) -> شيله من القائمة
            if (payload.new.status !== "pending") {
              setSubmissions((prev) =>
                prev.filter((s) => s.id !== payload.new.id)
              );
            }
          }
        }
      )
      .subscribe();

    // تنظيف الاشتراك لما تخرج
    return () => {
      supabase.removeChannel(channel);
    };
  }, [instructorId]);

  const getInitials = (name: string) =>
    (name || "ST")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours} h ago`;
    return `${days} d ago`;
  };

  if (loading) {
    return (
      <Card className="h-full border-border bg-card">
        <CardHeader>
          <CardTitle>Pending Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-medium text-foreground">
          Pending Reviews
        </CardTitle>
        {submissions.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            <Clock className="mr-1 h-3 w-3" />
            {submissions.length} waiting
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center mb-3">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-foreground">All caught up!</h3>
            <p className="text-sm text-muted-foreground">
              No pending submissions to review.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((submission) => (
              <div
                key={submission.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-3 bg-yellow-50/50 dark:bg-yellow-900/10 border-yellow-100 dark:border-yellow-900/30 transition-all animate-in fade-in slide-in-from-top-2"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <Avatar className="h-9 w-9 border border-yellow-200">
                    <AvatarImage src={submission.user?.avatar_url} />
                    <AvatarFallback>
                      {getInitials(submission.user?.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid gap-0.5 text-sm">
                    <span className="font-medium truncate leading-none text-foreground">
                      {submission.user?.full_name || "Unknown Student"}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {submission.title || "Assignment"} •{" "}
                      {submission.course?.title}
                    </span>
                    <span className="text-[10px] text-green-600 font-medium">
                      {formatDate(submission.submitted_at)}
                    </span>
                  </div>
                </div>

                <Button size="sm" className="h-8 text-xs bg-primary" asChild>
                  <Link href={`/instructor/submissions/${submission.id}`}>
                    Review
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
