"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { TournamentMatch, ChallengeData } from "@/components/tournament/types";
import { submitMatchResult, handleMatchTimeout } from "@/app/tournament/actions";
import { ArenaHeader } from "./ArenaHeader";
import { CodeEditor } from "./CodeEditor";
import { OpponentEditor } from "./OpponentEditor";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { Loader2, Play, FileText, Trophy, Clock, PlayCircle, ArrowRightCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import ReactMarkdown from 'react-markdown';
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
                                timerEnd,
                                allMatches = []
                            }: {
    matchId: string;
    initialMatch: TournamentMatch;
    currentUserId: string;
    challenge: ChallengeData | any;
    timerEnd: string | null;
    allMatches?: TournamentMatch[];
}) {
    const router = useRouter();
    const [match, setMatch] = useState<TournamentMatch>(initialMatch);
    const [matchesList, setMatchesList] = useState<TournamentMatch[]>(allMatches);
    const [myCode, setMyCode] = useState(challenge.starter_code || "");
    const [opponentCode, setOpponentCode] = useState(challenge.starter_code || "");

    const [p1Code, setP1Code] = useState(challenge.starter_code || "");
    const [p2Code, setP2Code] = useState(challenge.starter_code || "");

    const [isSubmitting, setIsSubmitting] = useState(false);

    const channelRef = useRef<any>(null);

    const isPlayer1 = currentUserId === match.player1_id;
    const isPlayer2 = currentUserId === match.player2_id;
    const isSpectator = !isPlayer1 && !isPlayer2;
    const opponentId = isPlayer1 ? match.player2_id : match.player1_id;

    // 🧠 1. نظام تسمية اللاعبين الذكي
    const playerAliases = useMemo(() => {
        const aliases: Record<string, string> = {};
        let counter = 1;
        const r1Matches = allMatches.filter(m => m.round_number === 1).sort((a,b) => a.created_at.localeCompare(b.created_at));
        r1Matches.forEach(m => {
            if (m.player1_id && !aliases[m.player1_id]) aliases[m.player1_id] = `Player ${counter++}`;
            if (m.player2_id && !aliases[m.player2_id]) aliases[m.player2_id] = `Player ${counter++}`;
        });
        return aliases;
    }, [allMatches]);

    const getPlayerName = (id: string | null) => {
        if (!id) return "TBD (Waiting)";
        const alias = playerAliases[id] || 'Player';
        return `${alias} (${id.substring(0,4)})`;
    };

    // ⏱️ 2. نظام التايمر المستقل لكل ماتش
    const calculatedTimerEnd = useMemo(() => {
        if (!match.start_time) return null;
        const durationMinutes = (challenge.estimated_minutes || 10) + 2;
        const startTimeMs = new Date(match.start_time).getTime();
        return new Date(startTimeMs + durationMinutes * 60000).toISOString();
    }, [match.start_time, challenge.estimated_minutes]);

    // 🔍 3. معرفة الماتش التالي
    const upNextMatchId = useMemo(() => {
        return matchesList.find(m => m.status === 'pending')?.id;
    }, [matchesList]);

    // 🔊 محرك الأصوات
    const playSound = (type: 'submit' | 'win' | 'lose') => {
        try {
            const soundUrls = {
                submit: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3",
                win: "https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3",
                lose: "https://assets.mixkit.co/active_storage/sfx/3128/3128-preview.mp3"
            };
            const audio = new Audio(soundUrls[type]);
            audio.play().catch(e => console.log("Audio auto-play blocked by browser:", e));
        } catch (error) {
            console.error("Audio play error", error);
        }
    };

    // ⏱️ 🚀 مراقب انتهاء الوقت
// ⏱️ 🚀 مراقب انتهاء الوقت (محدث للنقل الإجباري)
    // ⏱️ 🚀 مراقب انتهاء الوقت (المعدل الذكي + خطة الـ Reload بتاعتك)
    useEffect(() => {
        // لو الماتش خلص أو مفيش وقت، متعملش حاجة (حتى المتفرج مسموحله يبلغ السيرفر لو اللاعبين نايمين!)
        if (match.status === 'finished' || !calculatedTimerEnd) return;

        const checkTimer = setInterval(async () => {
            const now = new Date().getTime();
            const end = new Date(calculatedTimerEnd).getTime();

            // لو الوقت خلص
            if (end - now <= 0) {
                clearInterval(checkTimer);

                toast.error("⏱️ TIME IS UP! Match is ending...", { duration: 3000 });

                // 🚀 الفكرة بتاعتك: Reload إجباري بعد 15 ثانية لو الدنيا علقت
                setTimeout(() => {
                    window.location.reload();
                }, 15000);

                try {
                    // دلوقتي أي حد فاتح الصفحة هيبلغ السيرفر، والسيرفر هيقبل من أول واحد بس
                    const timeoutRes = await handleMatchTimeout(matchId);
                    if (timeoutRes && timeoutRes.nextMatchId) {
                        window.location.href = `/tournament/arena/${timeoutRes.nextMatchId}`;
                    } else if (timeoutRes) {
                        toast.info("🏁 Tournament Ended! No more matches.");
                    }
                } catch (err) {
                    console.log("Error checking timeout, waiting for fallback reload...");
                }
            }
        }, 1000);

        return () => clearInterval(checkTimer);
    }, [calculatedTimerEnd, match.status, matchId]);
    // Anti-Cheat: Visibility Change
    useEffect(() => {
        if (isSpectator || match.status === 'finished') return;
        const handleVisibilityChange = () => {
            if (document.hidden) toast.warning("⚠️ Anti-Cheat: Focus! Tab switching is monitored.", { duration: 3000 });
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [isSpectator, match.status]);

    // 📡 Realtime: Sync Code & Sidebar Updates
    useEffect(() => {
        const supabaseClient = createClient();
        const channel = supabaseClient.channel(`tournament_arena_${matchId}`, {
            config: { broadcast: { self: false }, presence: { key: currentUserId } },
        });

        channelRef.current = channel;

        channel
            .on("broadcast", { event: "code-update" }, (payload) => {
                const { userId, code } = payload.payload;
                if (isSpectator) {
                    if (userId === initialMatch.player1_id) setP1Code(code);
                    else if (userId === initialMatch.player2_id) setP2Code(code);
                } else {
                    if (userId === opponentId) setOpponentCode(code);
                }
            })
            .on("broadcast", { event: "reaction" }, (payload) => {
                toast(payload.payload.emoji, { position: 'top-center', duration: 2000, className: "text-4xl" });
            })
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "tournament_matches", filter: `tournament_id=eq.${initialMatch.tournament_id}` },
                (payload) => {
                    if (payload.eventType === 'UPDATE') {
                        const updatedMatch = payload.new as TournamentMatch;

                        // تحديث القائمة الجانبية (ده اللي هيشغل المراقب الذكي تحت)
                        setMatchesList(prev => prev.map(m => m.id === updatedMatch.id ? updatedMatch : m));

                        // تحديث بيانات الماتش الحالي بس لو لسه جواه
                        if (updatedMatch.id === matchId) {
                            setMatch(updatedMatch);
                            if (updatedMatch.status === 'finished') {
                                if (updatedMatch.winner_id === currentUserId) {
                                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                                    toast.success("🏆 VICTORY! You won the match!", { duration: 5000 });
                                } else if (!isSpectator) {
                                    toast.error("💀 DEFEAT! Better luck next time.", { duration: 5000 });
                                }
                            }
                        }
                    } else if (payload.eventType === 'INSERT') {
                        setMatchesList(prev => [...prev, payload.new as TournamentMatch]);
                    }
                }
            )
            .subscribe();

        return () => { supabaseClient.removeChannel(channel); };
    }, [matchId, currentUserId, opponentId, isSpectator, initialMatch.tournament_id]);

    // 🚀🚀🚀 المراقب الذكي للنقل التلقائي (The Bulletproof Watcher)
    useEffect(() => {
        // لو الماتش بتاعنا خلص.. هندور على أي ماتش شغال دلوقتي مش هو الماتش بتاعنا
        if (match.status === 'finished') {
            const nextLiveMatch = matchesList.find(m => m.status === 'in_progress' && m.id !== matchId);

            if (nextLiveMatch) {
                const isMyTurn = currentUserId === nextLiveMatch.player1_id || currentUserId === nextLiveMatch.player2_id;

                if (isMyTurn) {
                    toast.success("⚔️ It's your turn! Pulling you into the Arena...", { duration: 3000 });
                } else {
                    toast.info("🔴 Next match is LIVE! Tuning in...", { duration: 3000 });
                }

                // النقل السلس باستخدام الـ router
                setTimeout(() => {
                    router.push(`/tournament/arena/${nextLiveMatch.id}`);
                    router.refresh(); // لضمان جلب السؤال الجديد من السيرفر
                }, 2000);
            }
        }
    }, [matchesList, match.status, matchId, currentUserId, router]);


    // Broadcast Code
    useEffect(() => {
        if (isSpectator) return;
        const timeoutId = setTimeout(() => {
            if (channelRef.current && myCode !== challenge.starter_code) {
                channelRef.current.send({ type: "broadcast", event: "code-update", payload: { userId: currentUserId, code: myCode } });
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [myCode, isSpectator, currentUserId, challenge.starter_code]);

    const handleSubmit = async () => {
        if (isSpectator) return;
        setIsSubmitting(true);
        playSound('submit');
        toast.loading("Running tests against your code...");

        try {
            const fullCode = `${myCode}\n\n${challenge.test_code}`;
            const res = await fetch("/api/run", {
                method: "POST",
                body: JSON.stringify({ language: "javascript", code: fullCode }),
                headers: { "Content-Type": "application/json" }
            });

            const data = await res.json();
            toast.dismiss(); // نقفل رسالة التيست

            if (data.output && data.output.includes("PASSED")) {
                playSound('win');
                confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
                toast.success("✅ Correct! You solved the challenge!");

                // 🚀 رسالة تنبيه للمستخدم إن الذكاء الاصطناعي بيجهز الماتش (عشان ميستعجلش)
                const loadingToast = toast.loading("🤖 AI is generating the next match challenge... please wait (10-15s)");

                const winRes = await submitMatchResult(matchId, currentUserId);
                toast.dismiss(loadingToast); // نقفل رسالة الانتظار بعد ما السيرفر يخلص

                if (!winRes.success) {
                    if(winRes.error?.includes("already finished")) toast.info("Match already ended, but great job!");
                    else toast.error(winRes.error ?? "Failed to save points.");
                } else {
                    toast.success("🏆 25 XP Added! Next match is ready...");
                    // المراقـب الـذكي اللي فوق هيتكفل بالنقل دلوقتي!
                }
            } else {
                playSound('lose');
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

    // 🏆 مكون الـ Sidebar
    const renderSidebar = () => (
        <div className="h-full flex flex-col bg-muted/10 border-r">
            <div className="p-3 border-b bg-muted/40 font-bold flex items-center justify-center gap-2 text-sm">
                <Trophy className="w-4 h-4 text-yellow-500" /> Bracket
            </div>
            <ScrollArea className="flex-1 p-3">
                {matchesList.map((m, idx) => (
                    <div
                        key={m.id}
                        onClick={() => router.push(`/tournament/arena/${m.id}`)}
                        className={`p-3 mb-3 border rounded-lg text-xs cursor-pointer transition-all hover:scale-[1.02] ${
                            m.id === matchId ? 'bg-primary/10 border-primary ring-1 ring-primary' : 'bg-background hover:bg-muted'
                        }`}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className="font-bold">{m.round_number > 1 ? `Finals` : `Match ${idx + 1}`}</span>
                            {m.status === 'in_progress' && <span className="text-red-500 animate-pulse font-bold flex items-center gap-1"><PlayCircle className="w-3 h-3"/> LIVE</span>}
                            {m.status === 'pending' && m.id === upNextMatchId && <span className="text-yellow-500 font-bold flex items-center gap-1"><ArrowRightCircle className="w-3 h-3"/> UP NEXT</span>}
                            {m.status === 'pending' && m.id !== upNextMatchId && <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3"/> Waiting</span>}
                            {m.status === 'finished' && <span className="text-green-500 flex items-center gap-1"><Trophy className="w-3 h-3"/> Done</span>}
                        </div>
                        <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
                            <div className={`flex justify-between ${m.winner_id === m.player1_id ? 'text-green-500 font-bold' : m.winner_id ? 'line-through opacity-50' : ''}`}>
                                <span>{getPlayerName(m.player1_id)}</span>
                                {m.winner_id === m.player1_id && <Trophy className="w-3 h-3" />}
                            </div>
                            <div className="text-center font-black opacity-50 text-[10px]">VS</div>
                            <div className={`flex justify-between ${m.winner_id === m.player2_id ? 'text-green-500 font-bold' : m.winner_id ? 'line-through opacity-50' : ''}`}>
                                <span>{getPlayerName(m.player2_id)}</span>
                                {m.winner_id === m.player2_id && <Trophy className="w-3 h-3" />}
                            </div>
                        </div>
                    </div>
                ))}
            </ScrollArea>
        </div>
    );

    if (isSpectator) {
        return (
            <div className="h-screen flex flex-col bg-background overflow-hidden">
                <ArenaHeader player1={getPlayerName(match.player1_id)} player2={getPlayerName(match.player2_id)} endTime={calculatedTimerEnd} status={match.status} isSpectator={true} />
                <div className="flex-1 flex overflow-hidden">
                    <ResizablePanelGroup direction="horizontal">
                        <ResizablePanel defaultSize={15} minSize={12} maxSize={25}>{renderSidebar()}</ResizablePanel>
                        <ResizableHandle withHandle />
                        <ResizablePanel defaultSize={42.5}><div className="h-full flex flex-col"><div className="p-2 bg-muted text-center font-bold">{getPlayerName(match.player1_id)}</div><OpponentEditor code={p1Code} /></div></ResizablePanel>
                        <ResizableHandle />
                        <ResizablePanel defaultSize={42.5}><div className="h-full flex flex-col"><div className="p-2 bg-muted text-center font-bold">{getPlayerName(match.player2_id)}</div><OpponentEditor code={p2Code} /></div></ResizablePanel>
                    </ResizablePanelGroup>
                </div>
                <div className="p-4 bg-muted/50 flex justify-center gap-4 border-t z-10">
                    <Button variant="outline" size="sm" onClick={() => sendReaction('🔥')}>🔥 HYPE</Button>
                    <Button variant="outline" size="sm" onClick={() => sendReaction('👏')}>👏 CLAP</Button>
                    <Button variant="outline" size="sm" onClick={() => sendReaction('😱')}>😱 WOW</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col bg-background overflow-hidden">
            <ArenaHeader player1={getPlayerName(currentUserId)} player2={getPlayerName(opponentId)} endTime={calculatedTimerEnd} status={match.status} isSpectator={false} />
            <div className="flex-1 flex overflow-hidden">
                <ResizablePanelGroup direction="horizontal">
                    <ResizablePanel defaultSize={15} minSize={10} maxSize={20} collapsible={true}>{renderSidebar()}</ResizablePanel>
                    <ResizableHandle withHandle />
                    <ResizablePanel defaultSize={20} minSize={15} maxSize={30} collapsible={true}>
                        <div className="h-full flex flex-col bg-muted/20">
                            <div className="p-3 border-b bg-muted/40 font-bold flex items-center gap-2"><FileText className="w-4 h-4" /> Challenge</div>
                            <ScrollArea className="flex-1 p-4">
                                <h2 className="text-xl font-bold mb-2">{challenge.title}</h2>
                                <div className="prose dark:prose-invert text-sm">
                                    <ReactMarkdown>{challenge.description}</ReactMarkdown>
                                </div>
                            </ScrollArea>
                        </div>
                    </ResizablePanel>
                    <ResizableHandle withHandle />
                    <ResizablePanel defaultSize={35} minSize={25}>
                        <div className="h-full flex flex-col">
                            <div className="bg-secondary/20 p-2 flex justify-between items-center border-b">
                                <span className="text-sm font-bold flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"/> Your Editor</span>
                                <Button size="sm" onClick={handleSubmit} disabled={isSubmitting || match.status === 'finished'}>
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 mr-1" />} Submit
                                </Button>
                            </div>
                            <div className="flex-1 relative"><CodeEditor code={myCode} onChange={(v) => setMyCode(v)} readOnly={match.status === 'finished'} /></div>
                        </div>
                    </ResizablePanel>
                    <ResizableHandle withHandle />
                    <ResizablePanel defaultSize={30} minSize={20}>
                        <div className="h-full flex flex-col border-l">
                            <div className="bg-destructive/10 p-2 border-b"><span className="text-sm font-bold flex items-center gap-2 text-destructive"><span className="w-2 h-2 rounded-full bg-destructive"/> Opponent View</span></div>
                            <div className="flex-1"><OpponentEditor code={opponentCode} /></div>
                        </div>
                    </ResizablePanel>
                </ResizablePanelGroup>
            </div>
        </div>
    );
}