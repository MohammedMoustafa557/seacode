"use client";

import { useEffect, useState, useRef } from "react";
import Editor from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Loader2, Play } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { RealtimeChannel } from "@supabase/supabase-js";

interface ArenaUIProps {
  matchId: string;
}

export function ArenaUI({ matchId }: ArenaUIProps) {
  const [myCode, setMyCode] = useState("// Write your code here\nconsole.log('Hello World');");
  const [opponentCode, setOpponentCode] = useState("// Opponent code will appear here\n");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [userId, setUserId] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<string>("--:--");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      }
    };
    getUser();
  }, []);

  useEffect(() => {
    if (!matchId || !userId) return;

    // Join the match channel
    const channel = supabase.channel(`match:${matchId}`, {
      config: {
        broadcast: { self: false },
      },
    });

    channel
      .on("broadcast", { event: "code-update" }, (payload) => {
        // If the update is not from me, it's the opponent
        if (payload.payload.userId !== userId) {
            setOpponentCode(payload.payload.code);
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
            // console.log("Connected to match channel");
        }
      });

    channelRef.current = channel;

    // Fetch tournament details for timer
    const setupTimer = async () => {
        const { data: match } = await supabase.from("tournament_matches").select("tournament_id").eq("id", matchId).single();
        if (!match) return;

        const tournamentId = match.tournament_id;

        const timerChannel = supabase.channel(`tournament:${tournamentId}`)
            .on("broadcast", { event: "timer-update" }, (payload) => {
                const endTime = new Date(payload.payload.endTime).getTime();
                startCountdown(endTime);
            })
            .subscribe();

        const { data: tournament } = await supabase.from("tournaments").select("timer_end").eq("id", tournamentId).single();
        if (tournament?.timer_end) {
            startCountdown(new Date(tournament.timer_end).getTime());
        }

        return () => {
            supabase.removeChannel(timerChannel);
        };
    };

    const cleanupTimer = setupTimer();

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      cleanupTimer.then(cleanup => cleanup && cleanup());
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [matchId, userId]);

  const startCountdown = (endTime: number) => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    const update = () => {
        const now = Date.now();
        const diff = endTime - now;
        if (diff <= 0) {
            setTimeLeft("00:00");
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        } else {
            const minutes = Math.floor(diff / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            setTimeLeft(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        }
    };

    update();
    timerIntervalRef.current = setInterval(update, 1000);
  };

  const handleEditorChange = (value: string | undefined) => {
    const code = value || "";
    setMyCode(code);

    if (channelRef.current && userId) {
        channelRef.current.send({
            type: "broadcast",
            event: "code-update",
            payload: {
                userId: userId,
                code: code
            }
        });
    }
  };

  const handleRun = async () => {
    setIsRunning(true);
    setOutput("Running code...");

    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: "javascript",
          code: myCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.output || "Failed to execute code");
      }

      setOutput(data.output);
    } catch (error: any) {
      setOutput(`Error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-card">
        <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold">Match Arena: {matchId}</h1>
            <div className="bg-primary/10 px-3 py-1 rounded-md font-mono text-xl font-bold text-primary">
                {timeLeft}
            </div>
        </div>
        <Button onClick={handleRun} disabled={isRunning} className="gap-2">
          {isRunning ? <Loader2 className="animate-spin w-4 h-4" /> : <Play className="w-4 h-4" />}
          Run & Submit
        </Button>
      </header>

      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50} minSize={30}>
            <div className="h-full border-r relative flex flex-col">
              <div className="bg-muted px-4 py-1 text-xs font-mono border-b flex justify-between items-center">
                <span>My Editor (JavaScript)</span>
              </div>
              <div className="flex-1">
                <Editor
                  height="100%"
                  defaultLanguage="javascript"
                  theme="vs-dark"
                  value={myCode}
                  onChange={handleEditorChange}
                  options={{ minimap: { enabled: false }, fontSize: 14 }}
                />
              </div>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel defaultSize={50} minSize={30}>
            <div className="h-full relative flex flex-col bg-gray-900/50">
               <div className="bg-muted px-4 py-1 text-xs font-mono border-b flex justify-between items-center opacity-70">
                <span>Opponent's View (Read Only)</span>
              </div>
              <div className="flex-1 opacity-80 pointer-events-none grayscale-[0.3]">
                <Editor
                  height="100%"
                  defaultLanguage="javascript"
                  theme="vs-dark"
                  value={opponentCode}
                  options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14 }}
                />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <div className="h-48 border-t bg-black p-4 font-mono text-sm overflow-auto">
        <div className="uppercase text-xs text-gray-500 mb-2 border-b border-gray-800 pb-1">Console Output</div>
        <pre className="text-green-400 whitespace-pre-wrap">{output || "Ready..."}</pre>
      </div>
    </div>
  );
}
