"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { TournamentParticipant } from "@/components/tournament/types";
import { Button } from "@/components/ui/button";
import { generateBracket } from "@/app/tournament/actions";
import { toast } from "sonner";
import { Users, Play, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function TournamentLobby({ tournamentId }: { tournamentId: string }) {
  const [participants, setParticipants] = useState<TournamentParticipant[]>([]);
  const [isStarting, setIsStarting] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    // 1. Fetch initial participants
    const fetchParticipants = async () => {
      const { data } = await supabase
        .from("tournament_participants")
        .select("*")
        .eq("tournament_id", tournamentId)
        .eq("status", "registered");
      if (data) setParticipants(data);
    };

    fetchParticipants();

    // 2. Subscribe to realtime changes
    const channel = supabase
      .channel(`lobby-${tournamentId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournament_participants",
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setParticipants((prev) => [...prev, payload.new as TournamentParticipant]);
          } else if (payload.eventType === "DELETE") {
            setParticipants((prev) => prev.filter((p) => p.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId, supabase]);

  const handleStart = async () => {
    if (participants.length < 2) {
      toast.error("Need at least 2 participants to start.");
      return;
    }

    setIsStarting(true);
    const result = await generateBracket(tournamentId);
    setIsStarting(false);

    if (result.success) {
      toast.success("Tournament Started!");
    } else {
      toast.error(result.error);
    }
  };

  return (
    <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="w-5 h-5" />
                Registered Students ({participants.length})
            </CardTitle>
            <Button onClick={handleStart} disabled={participants.length < 2 || isStarting} size="sm">
              {isStarting ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              Start Tournament
            </Button>
        </CardHeader>
        <CardContent>
            {participants.length === 0 ? (
                <div className="text-center py-8 border rounded-lg border-dashed text-muted-foreground">
                  <p>Waiting for students to join...</p>
                  <p className="text-xs mt-1">Share the tournament link with them.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {participants.map((p) => (
                      <div key={p.id} className="p-3 bg-secondary/50 rounded-md flex flex-col items-center justify-center gap-2 text-center animate-in fade-in zoom-in duration-300">
                        <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center font-bold text-primary">
                          {(p.user_id || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-xs truncate w-full font-mono" title={p.user_id}>
                          {p.user_id.slice(0, 8)}...
                        </span>
                      </div>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
  );
}
