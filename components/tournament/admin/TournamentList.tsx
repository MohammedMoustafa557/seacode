"use client";

import { Tournament } from "@/components/tournament/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export function TournamentList({
  tournaments,
  onSelect
}: {
  tournaments: Tournament[];
  onSelect: (t: Tournament) => void;
}) {
  if (tournaments.length === 0) {
    return (
        <div className="col-span-full text-center p-8 border rounded-lg border-dashed text-muted-foreground">
          No tournaments created yet.
        </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {tournaments.map((t) => (
        <Card
          key={t.id}
          className="cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => onSelect(t)}
        >
          <CardHeader>
            <div className="flex justify-between items-start">
              <CardTitle className="text-lg">{t.title}</CardTitle>
              <Badge variant={t.status === "in_progress" ? "default" : t.status === "finished" ? "secondary" : "outline"}>
                {t.status}
              </Badge>
            </div>
            <CardDescription>{t.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground mb-4">
              Start: {t.start_time ? format(new Date(t.start_time), "PPp") : "TBD"}
            </div>
            <Button variant="ghost" className="w-full" size="sm">Manage</Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
