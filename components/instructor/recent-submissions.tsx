"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { CheckCircle, Clock, Eye, AlertTriangle } from "lucide-react"

export function RecentSubmissions({ instructorId }: { instructorId: string }) {
  const [submissions, setSubmissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [debugError, setDebugError] = useState<string | null>(null)

  useEffect(() => {
    console.log("🔹 1. Component Started. Instructor ID:", instructorId);

    async function fetchSubmissions() {
      if (!instructorId) {
        console.error("❌ Error: No Instructor ID passed to component!");
        setDebugError("Missing Instructor ID");
        setLoading(false);
        return;
      }

      setLoading(true);
      console.log("🔹 2. Fetching submissions from Supabase...");

      try {
        // Query starts here
        const { data, error } = await supabase
          .from('submissions')
          .select(`
              id, title, status, submitted_at, grade,
              user:profiles!submissions_user_id_fkey(full_name, avatar_url),
              course:courses(title)
          `)
          .order('submitted_at', { ascending: false })
          .limit(5);
        
        // Log the raw result
        console.log("🔹 3. Supabase Response:", { data, error });

        if (error) {
            console.error("❌ Supabase Error:", error);
            setDebugError(error.message);
        }

        if (data) {
            console.log("✅ Data received. Count:", data.length);
            if (data.length > 0) {
                console.log("🔎 Sample Row:", data[0]);
                if (data[0].user === null) {
                    console.warn("⚠️ Warning: User object is null! Foreign Key issue?");
                }
            }
            setSubmissions(data);
        }
          
      } catch (err: any) {
        console.error("❌ Unexpected Catch Error:", err);
        setDebugError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchSubmissions();
  }, [instructorId])

  // Helper functions
  const getInitials = (name: string) => (name || "ST").split(" ").map(n=>n[0]).join("").toUpperCase().slice(0, 2);
  
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const diff = new Date().getTime() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours} h ago`;
    return `${days} d ago`;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle>Recent Submissions</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-20 w-full" /></CardContent>
      </Card>
    )
  }

  // Debugging UI: Show error on screen if happens
  if (debugError) {
      return (
        <Card className="border-red-500 bg-red-50">
            <CardContent className="pt-6 text-red-600">
                <p className="font-bold flex gap-2"><AlertTriangle /> Error Loading Data:</p>
                <code className="text-xs">{debugError}</code>
            </CardContent>
        </Card>
      )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-foreground">Recent Submissions</CardTitle>
        {submissions.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            <Clock className="mr-1 h-3 w-3" />
            {submissions.filter(s => s.status === "pending").length} pending
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="text-center py-4">
             <p className="text-muted-foreground">No submissions found.</p>
             <p className="text-xs text-muted-foreground mt-1">(Check Console F12 for details)</p>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((submission) => (
              <div key={submission.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarImage src={submission.user?.avatar_url} />
                  <AvatarFallback>{getInitials(submission.user?.full_name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm truncate">
                    {submission.user?.full_name || "Unknown Student"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{submission.title || "Untitled"}</p>
                  <p className="text-xs text-muted-foreground">
                    {submission.course?.title} • {formatDate(submission.submitted_at)}
                  </p>
                </div>
                <Button size="sm" className="h-8" asChild>
                    <Link href={`/instructor/submissions/${submission.id}`}>
                      <Eye className="mr-1 h-3.5 w-3.5" /> Review
                    </Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}