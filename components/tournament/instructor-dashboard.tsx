"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Clock } from "lucide-react";
import { Tournament } from "@/lib/db/types";
import { toast } from "sonner";

export function InstructorDashboard() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTournaments();
  }, []);

  const fetchTournaments = async () => {
    const { data, error } = await supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) setTournaments(data as unknown as Tournament[]);
    setLoading(false);
  };

  const createTournament = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        toast.error("You must be logged in to create a tournament.");
        return;
    }

    const { error } = await supabase.from("tournaments").insert({
      title: "New Tournament",
      description: "A new coding battle",
      start_time: new Date().toISOString(),
      status: "open",
      instructor_id: user.id
    });

    if (error) {
        toast.error("Failed to create tournament: " + error.message);
    } else {
        toast.success("Tournament created!");
        fetchTournaments();
    }
  };

  const startTimer = async (tournamentId: string) => {
    const durationMinutes = 30;
    const endTime = new Date(Date.now() + durationMinutes * 60000).toISOString();

    const { error } = await supabase
      .from("tournaments")
      .update({ timer_end: endTime, status: "active" })
      .eq("id", tournamentId);

    if (error) {
        toast.error("Failed to start timer");
    } else {
        toast.success("Timer started for 30 minutes!");
        fetchTournaments();

        supabase.channel(`tournament:${tournamentId}`).send({
            type: "broadcast",
            event: "timer-update",
            payload: { endTime }
        });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Instructor Dashboard</h2>
        <Button onClick={createTournament}>Create Tournament</Button>
      </div>

      {loading ? (
        <Loader2 className="h-8 w-8 animate-spin mx-auto" />
      ) : (
        <div className="grid gap-4">
          {tournaments.map((tournament) => (
            <Card key={tournament.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle>{tournament.title}</CardTitle>
                <Button variant="outline" size="sm" onClick={() => startTimer(tournament.id)}>
                    <Clock className="mr-2 h-4 w-4" />
                    Start 30m Timer
                </Button>
              </CardHeader>
              <CardContent>
                <p>{tournament.description}</p>
                <div className="mt-2 text-sm text-muted-foreground">
                  Status: {tournament.status} | Start: {new Date(tournament.start_time).toLocaleString()}
                </div>
                {tournament.timer_end && (
                    <div className="mt-2 text-sm font-semibold text-red-500">
                        Ends at: {new Date(tournament.timer_end).toLocaleTimeString()}
                    </div>
                )}
              </CardContent>
            </Card>
          ))}
          {tournaments.length === 0 && <p className="text-muted-foreground">No tournaments found.</p>}
        </div>
      )}
    </div>
  );
}
