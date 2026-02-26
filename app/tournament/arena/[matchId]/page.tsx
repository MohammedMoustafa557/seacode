"use client";

import { ArenaUI } from "@/components/tournament/arena-ui";
import { useParams } from "next/navigation";

export default function ArenaPage() {
  const params = useParams();
  const matchId = params.matchId as string;

  return (
    <div className="h-screen w-full bg-background">
      <ArenaUI matchId={matchId} />
    </div>
  );
}
