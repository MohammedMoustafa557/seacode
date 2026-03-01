"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Timer } from "lucide-react";

export function ArenaHeader({
                                player1,
                                player2,
                                endTime,
                                status,
                                isSpectator = false // 👈 ضفنا المتغير السحري ده
                            }: {
    player1: string;
    player2: string | null;
    endTime: string | null;
    status: string;
    isSpectator?: boolean;
}) {
    const [timeLeft, setTimeLeft] = useState<string>("00:00");

    useEffect(() => {
        if (!endTime || status === 'finished') {
            if (status === 'finished') setTimeLeft("FINISHED");
            return;
        }

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(endTime).getTime();
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft("00:00");
                clearInterval(interval);
            } else {
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setTimeLeft(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [endTime, status]);

    return (
        <div className="flex items-center justify-between p-4 bg-background border-b shadow-sm sticky top-0 z-50 h-16">
            <div className="flex items-center gap-6 flex-1">
                <div className="flex flex-col items-start min-w-[100px]">
                    {/* 👈 شلنا الـ slice عشان يعرض الاسم بالكامل زي ما الـ Client بيبعته */}
                    <span className="font-bold text-lg text-primary truncate max-w-[200px]">{player1 || "Unknown"}</span>
                    {/* 👈 لو متفرج يكتب Fighter 1، لو لاعب يكتب YOU */}
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                {isSpectator ? "FIGHTER 1" : "YOU"}
            </span>
                </div>
                <div className="text-2xl font-black text-muted-foreground/20 italic">VS</div>
                <div className="flex flex-col items-end min-w-[100px]">
                    <span className="font-bold text-lg text-destructive truncate max-w-[200px]">{player2 || "Waiting..."}</span>
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                {isSpectator ? "FIGHTER 2" : "OPPONENT"}
            </span>
                </div>
            </div>

            <div className="flex items-center gap-2 bg-secondary/50 px-4 py-1.5 rounded-full font-mono text-xl font-bold border border-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.3)]">
                <Timer className="w-5 h-5 text-primary" />
                <span className={timeLeft === "00:00" ? "text-destructive" : ""}>{timeLeft}</span>
            </div>

            <div className="flex-1 flex justify-end">
                <Badge variant={status === 'finished' ? 'secondary' : status === 'in_progress' ? 'default' : 'outline'}>
                    {status.toUpperCase().replace("_", " ")}
                </Badge>
            </div>
        </div>
    );
}