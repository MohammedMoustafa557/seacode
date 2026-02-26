"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/utils/supabase/client";
import { TournamentMatch, ChallengeData } from "@/components/tournament/types";
import { ArenaHeader } from "./ArenaHeader";
import { CodeEditor } from "./CodeEditor";
import { OpponentEditor } from "./OpponentEditor";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { submitMatchResult } from "@/app/tournament/actions";
import confetti from "canvas-confetti";
import { Loader2, Play, Flame, FileText } from "lucide-react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";

export function ArenaClient({
  matchId,
  initialMatch,
  currentUserId,
  challenge,
  timerEnd
}: {
  matchId: string;
  initialMatch: TournamentMatch;
  currentUserId: string;
  challenge: ChallengeData;
  timerEnd: string | null;
}) {
  const [match, setMatch] = useState<TournamentMatch>(initialMatch);
  const [myCode, setMyCode] = useState(challenge.starter_code);
  const [opponentCode, setOpponentCode] = useState(challenge.starter_code);

  // Spectator Code State
  const [p1Code, setP1Code] = useState(challenge.starter_code);
  const [p2Code, setP2Code] = useState(challenge.starter_code);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const supabase = createClient();
  const channelRef = useRef<any>(null);

  const isPlayer1 = currentUserId === match.player1_id;
  const isPlayer2 = currentUserId === match.player2_id;
  const isSpectator = !isPlayer1 && !isPlayer2;

  // Determine Opponent ID
  const opponentId = isPlayer1 ? match.player2_id : match.player1_id;

  // Anti-Cheat: Visibility Change
  useEffect(() => {
    if (isSpectator || match.status === 'finished') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
         toast.warning("⚠️ Anti-Cheat: Focus! Tab switching is monitored.", { duration: 3000 });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isSpectator, match.status]);

  // Realtime
  useEffect(() => {
    const channel = supabase.channel(`tournament_arena_${matchId}`, {
      config: {
        broadcast: { self: false },
        presence: { key: currentUserId },
      },
    });

    channelRef.current = channel;

    channel
      .on("broadcast", { event: "code-update" }, (payload) => {
         const { userId, code } = payload.payload;

         if (isSpectator) {
             if (userId === match.player1_id) setP1Code(code);
             else if (userId === match.player2_id) setP2Code(code);
         } else {
             if (userId === opponentId) {
                 setOpponentCode(code);
             }
         }
      })
      .on("broadcast", { event: "reaction" }, (payload) => {
          toast(payload.payload.emoji, { position: 'top-center', duration: 2000, className: "text-4xl" });
      })
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tournament_matches", filter: `id=eq.${matchId}` },
        (payload) => {
            setMatch(payload.new as TournamentMatch);
            const winner = payload.new.winner_id;

            if (payload.new.status === 'finished') {
                if (winner === currentUserId) {
                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                    toast.success("🏆 VICTORY! You won the match!", { duration: 10000 });
                } else if (!isSpectator) {
                    toast.error("💀 DEFEAT! Better luck next time.", { duration: 10000 });
                } else {
                    toast.info("Match Finished! Winner declared.", { duration: 5000 });
                    confetti();
                }
            }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, currentUserId, opponentId, isSpectator, supabase, match.player1_id, match.player2_id]);

  // Broadcast Code (Debounced via useEffect)
  useEffect(() => {
      if (isSpectator) return;

      const timeoutId = setTimeout(() => {
          if (channelRef.current && myCode !== challenge.starter_code) {
               channelRef.current.send({
                  type: "broadcast",
                  event: "code-update",
                  payload: { userId: currentUserId, code: myCode }
              });
          }
      }, 300);

      return () => clearTimeout(timeoutId);
  }, [myCode, isSpectator, currentUserId, challenge.starter_code]);

  const handleCodeChange = (value: string) => {
    setMyCode(value);
  };

  const handleSubmit = async () => {
    if (isSpectator) return;

    setIsSubmitting(true);
    toast.loading("Running tests against your code...");

    try {
        const fullCode = `${myCode}\n\n${challenge.test_code}`;

        const res = await fetch("/api/run", {
            method: "POST",
            body: JSON.stringify({ language: "javascript", code: fullCode }),
            headers: { "Content-Type": "application/json" }
        });

        const data = await res.json();

        if (data.output && data.output.includes("PASSED")) {
            toast.dismiss();
            toast.success("All Tests Passed! 🚀 Claiming Victory...");

            const winRes = await submitMatchResult(matchId, currentUserId);
            if (!winRes.success) {
                toast.error(winRes.error || "Failed to submit result");
            }
        } else {
            toast.dismiss();
            toast.error("Tests Failed ❌ Check output.");
            toast.message("Output Log", { description: data.output || "No output generated" });
        }

    } catch (e) {
        toast.dismiss();
        toast.error("Submission error. Try again.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const sendReaction = (emoji: string) => {
      channelRef.current?.send({ type: 'broadcast', event: 'reaction', payload: { emoji } });
      toast(emoji, { position: 'bottom-center' });
  };

  if (isSpectator) {
      return (
          <div className="h-screen flex flex-col bg-background">
              <ArenaHeader
                  player1={match.player1_id || "Player 1"}
                  player2={match.player2_id || "Player 2"}
                  endTime={timerEnd || match.end_time}
                  status={match.status}
              />
              <div className="flex-1 flex overflow-hidden">
                <ResizablePanelGroup direction="horizontal">
                     <ResizablePanel defaultSize={50}>
                        <div className="h-full flex flex-col border-r">
                             <div className="p-2 bg-muted text-center font-bold">Player 1</div>
                             <OpponentEditor code={p1Code} />
                        </div>
                     </ResizablePanel>
                     <ResizableHandle />
                     <ResizablePanel defaultSize={50}>
                        <div className="h-full flex flex-col">
                             <div className="p-2 bg-muted text-center font-bold">Player 2</div>
                             <OpponentEditor code={p2Code} />
                        </div>
                     </ResizablePanel>
                </ResizablePanelGroup>
              </div>
              <div className="p-4 bg-muted/50 flex justify-center gap-4">
                  <Button variant="outline" onClick={() => sendReaction('🔥')}>🔥 HYPE</Button>
                  <Button variant="outline" onClick={() => sendReaction('👏')}>👏 CLAP</Button>
                  <Button variant="outline" onClick={() => sendReaction('😱')}>😱 WOW</Button>
              </div>
          </div>
      );
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
        <ArenaHeader
            player1={currentUserId}
            player2={opponentId}
            endTime={timerEnd || match.end_time}
            status={match.status}
        />

        <div className="flex-1 flex overflow-hidden">
            <ResizablePanelGroup direction="horizontal">
                <ResizablePanel defaultSize={20} minSize={15} maxSize={40} collapsible={true}>
                    <div className="h-full flex flex-col bg-muted/20 border-r">
                         <div className="p-3 border-b bg-muted/40 font-bold flex items-center gap-2">
                             <FileText className="w-4 h-4" /> Challenge
                         </div>
                         <ScrollArea className="flex-1 p-4">
                             <h2 className="text-xl font-bold mb-2">{challenge.title}</h2>
                             <div className="prose dark:prose-invert text-sm">
                                 <p className="whitespace-pre-wrap">{challenge.description}</p>
                             </div>
                         </ScrollArea>
                    </div>
                </ResizablePanel>

                <ResizableHandle withHandle />

                <ResizablePanel defaultSize={40} minSize={30}>
                    <div className="h-full flex flex-col">
                        <div className="bg-secondary/20 p-2 flex justify-between items-center border-b">
                            <span className="text-sm font-bold flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"/>
                                Your Editor
                            </span>
                            <div className="flex gap-2">
                                <Button size="sm" onClick={handleSubmit} disabled={isSubmitting || match.status === 'finished'}>
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
                                    Submit
                                </Button>
                            </div>
                        </div>
                        <div className="flex-1 relative">
                             <CodeEditor
                                code={myCode}
                                onChange={handleCodeChange}
                                readOnly={match.status === 'finished'}
                             />
                        </div>
                    </div>
                </ResizablePanel>

                <ResizableHandle withHandle />

                <ResizablePanel defaultSize={40} minSize={30}>
                    <div className="h-full flex flex-col border-l">
                         <div className="bg-destructive/10 p-2 border-b">
                            <span className="text-sm font-bold flex items-center gap-2 text-destructive">
                                <span className="w-2 h-2 rounded-full bg-destructive"/>
                                Opponent's View
                            </span>
                        </div>
                        <div className="flex-1">
                            <OpponentEditor code={opponentCode} />
                        </div>
                    </div>
                </ResizablePanel>
            </ResizablePanelGroup>
        </div>
    </div>
  );
}
