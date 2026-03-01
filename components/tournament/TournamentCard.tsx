import { Tournament } from "./types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Swords, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

export function TournamentCard({
  tournament,
  isJoined,
  onJoin,
  onEnter
}: {
  tournament: Tournament;
  isJoined: boolean;
  onJoin: () => void;
  onEnter: () => void;
}) {
  const isStarted = tournament.status === "in_progress";

  return (
    <Card className="flex flex-col h-full hover:shadow-lg transition-shadow border-l-4 border-l-primary/50 relative overflow-hidden">
      {isStarted && (
        <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
            <Swords className="w-32 h-32" />
        </div>
      )}
      <CardHeader>
        <div className="flex justify-between items-start mb-2">
            <Badge variant={isStarted ? "destructive" : "secondary"} className={isStarted ? "animate-pulse" : ""}>
                {isStarted ? "LIVE NOW" : "UPCOMING"}
            </Badge>
            {isJoined && <Badge variant="outline" className="border-green-500 text-green-500 bg-green-500/10"><CheckCircle2 className="w-3 h-3 mr-1"/> Registered</Badge>}
        </div>
        <CardTitle className="text-xl">{tournament.title}</CardTitle>
        <CardDescription className="line-clamp-2">{tournament.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow space-y-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>{tournament.start_time ? format(new Date(tournament.start_time), "PPP p") : "TBA"}</span>
        </div>
        <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>Duration: Approx {tournament.timer_end ? "Active" : "N/A"}</span>
        </div>
      </CardContent>
      <CardFooter>
        {isStarted ? (
             isJoined ? (
                 <Button className="w-full gap-2" onClick={onEnter} variant="destructive">
                     <Swords className="w-4 h-4" /> Enter Arena
                 </Button>
             ) : (
                 <Button className="w-full" variant="secondary" disabled>Tournament In Progress</Button>
             )
        ) : (
            <Button className="w-full" onClick={onJoin} disabled={isJoined} variant={isJoined ? "secondary" : "default"}>
                {isJoined ? "Waiting for Start..." : "Register Now"}
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}
