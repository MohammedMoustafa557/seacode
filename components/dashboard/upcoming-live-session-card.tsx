"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Video, Clock, Loader2, CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LiveSession {
  id: string;
  title: string;
  scheduled_at: string;
  meeting_link: string;
  courses: {
    title: string;
  } | null;
}

// Countdown Timer Hook
const useCountdown = (targetDate: string) => {
  const countDownDate = new Date(targetDate).getTime();
  const [countDown, setCountDown] = useState(
    countDownDate - new Date().getTime()
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setCountDown(countDownDate - new Date().getTime());
    }, 1000);

    return () => clearInterval(interval);
  }, [countDownDate]);

  const days = Math.floor(countDown / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (countDown % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
  );
  const minutes = Math.floor((countDown % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((countDown % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds, isTimeUp: countDown < 0 };
};

export function UpcomingLiveSessionCard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<LiveSession[]>([]);

  useEffect(() => {
    if (!user) return;

   const fetchNextSession = async () => {
  const { data: enrollments, error: enrollError } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("user_id", user.id)
    .not("course_id", "is", null); // Filter out track-level enrollments

  if (enrollError || !enrollments || enrollments.length === 0) {
    setLoading(false);
    return;
  }

  const courseIds = enrollments.map((e) => e.course_id);

  const { data: sessionData, error: sessionError } = await supabase
    .from("live_sessions")
    .select("*, courses(title)")
    .in("course_id", courseIds)
    .gt("scheduled_at", new Date().toISOString())
    .order("scheduled_at", { ascending: true });

  if (sessionError) {
    console.error("Error fetching live sessions:", sessionError);
  } else if (sessionData) {
    setSessions(sessionData);
  }
  setLoading(false);
};

    fetchNextSession();
  }, [user]);

  const nextSession = sessions.length > 0 ? sessions[0] : null;
  const { days, hours, minutes, seconds, isTimeUp } = useCountdown(
    nextSession?.scheduled_at || ""
  );

  if (loading) {
    return (
      <Card className="flex items-center justify-center p-10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (sessions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Video className="h-5 w-5 text-primary" />
            Upcoming Live Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-6">
            No upcoming live sessions scheduled.
          </p>
        </CardContent>
      </Card>
    );
  }

  const canJoin =
    nextSession && minutes < 10 && days === 0 && hours === 0 && !isTimeUp;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Video className="h-5 w-5 text-primary" />
          Upcoming Live Sessions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Next session with countdown */}
        <div className="space-y-4 rounded-lg border border-primary/20 bg-gradient-to-br from-primary/10 to-transparent p-4">
          <div>
            <p className="text-xs text-muted-foreground">
              {nextSession?.courses?.title}
            </p>
            <h3 className="font-semibold text-lg">{nextSession?.title}</h3>
          </div>

          {!isTimeUp && (
            <div className="flex items-center justify-center gap-4 rounded-lg bg-muted/50 p-4 text-center">
              <div>
                <span className="text-2xl font-bold">
                  {String(days).padStart(2, "0")}
                </span>
                <p className="text-xs text-muted-foreground">Days</p>
              </div>
              <div>
                <span className="text-2xl font-bold">
                  {String(hours).padStart(2, "0")}
                </span>
                <p className="text-xs text-muted-foreground">Hours</p>
              </div>
              <div>
                <span className="text-2xl font-bold">
                  {String(minutes).padStart(2, "0")}
                </span>
                <p className="text-xs text-muted-foreground">Mins</p>
              </div>
              <div>
                <span className="text-2xl font-bold">
                  {String(seconds).padStart(2, "0")}
                </span>
                <p className="text-xs text-muted-foreground">Secs</p>
              </div>
            </div>
          )}

          <Button className="w-full" asChild disabled={!canJoin && !isTimeUp}>
            <Link
              href={canJoin || isTimeUp ? `/meeting/${nextSession?.id}` : "#"}
            >
              <Clock className="mr-2 h-4 w-4" />
              {isTimeUp
                ? "Session has started"
                : canJoin
                ? "Join Now"
                : "Join Before 10 Mins"}
            </Link>
          </Button>
        </div>

        {/* Later sessions */}
        {sessions.length > 1 && (
          <div className="space-y-3 border-t pt-4">
            {sessions.slice(1).map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-4"
              >
                <CalendarClock className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                <div className="flex-grow">
                  <p className="font-medium leading-tight text-sm">
                    {session.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {session.courses?.title}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="whitespace-nowrap font-mono text-xs"
                >
                  {new Date(session.scheduled_at).toLocaleDateString()}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
