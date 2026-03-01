"use client";

import { useEffect, useState } from "react";
import { Tournament } from "@/components/tournament/types";
import { createClient } from "@/utils/supabase/client";
import { TournamentCard } from "./TournamentCard";
import { joinTournament, getMyMatch } from "@/app/tournament/actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function LobbyView({
  initialTournaments,
  initialJoinedIds
}: {
  initialTournaments: Tournament[];
  initialJoinedIds: string[];
}) {
  const [tournaments, setTournaments] = useState(initialTournaments);
  const [joinedIds, setJoinedIds] = useState(initialJoinedIds);
  const [isLoading, setIsLoading] = useState<string | null>(null); // tournamentId
  const supabase = createClient();
  const router = useRouter();

  // Realtime subscription to Tournaments
  useEffect(() => {
    const channel = supabase
      .channel("student-lobby")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournaments",
        },
        (payload) => {
           if (payload.eventType === 'INSERT') {
               // Only add if not finished
               if ((payload.new as Tournament).status !== 'finished') {
                   setTournaments(prev => [payload.new as Tournament, ...prev]);
               }
           } else if (payload.eventType === 'UPDATE') {
               setTournaments(prev => prev.map(t => t.id === payload.new.id ? payload.new as Tournament : t));
               // Remove if finished? Maybe keep but update status.
               if ((payload.new as Tournament).status === 'finished') {
                   setTournaments(prev => prev.filter(t => t.id !== payload.new.id));
               }
           } else if (payload.eventType === 'DELETE') {
               setTournaments(prev => prev.filter(t => t.id !== payload.old.id));
           }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const handleJoin = async (id: string) => {
    setIsLoading(id);
    toast.loading("Joining...");
    const result = await joinTournament(id);
    toast.dismiss();
    setIsLoading(null);

    if (result.success) {
      toast.success("Joined successfully!");
      setJoinedIds(prev => [...prev, id]);
    } else {
      toast.error(result.error);
    }
  };

  const handleEnter = async (id: string) => {
      setIsLoading(id);
      toast.loading("Finding your match...");
      const match = await getMyMatch(id);
      toast.dismiss();
      setIsLoading(null);

      if (match) {
          router.push(`/tournament/arena/${match.id}`);
      } else {
          toast.error("Match not found. Please wait or contact instructor.");
      }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {tournaments.length === 0 ? (
          <div className="col-span-full text-center py-12 border rounded-lg border-dashed">
              <h3 className="text-xl font-semibold text-muted-foreground">No active tournaments</h3>
              <p className="text-sm text-muted-foreground mt-2">Check back later for new battles.</p>
          </div>
      ) : (
          tournaments.map(t => (
            <div key={t.id} className="relative">
                <TournamentCard
                  tournament={t}
                  isJoined={joinedIds.includes(t.id)}
                  onJoin={() => handleJoin(t.id)}
                  onEnter={() => handleEnter(t.id)}
                />
                {isLoading === t.id && (
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center backdrop-blur-sm rounded-lg z-10">
                        <Loader2 className="animate-spin w-8 h-8 text-primary" />
                    </div>
                )}
            </div>
          ))
      )}
    </div>
  );
}
