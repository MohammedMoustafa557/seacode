"use client";

import { useState } from "react";
import { Tournament } from "@/components/tournament/types";
import { CreateTournamentForm } from "./CreateTournamentForm";
import { TournamentList } from "./TournamentList";
import { TournamentLobby } from "./TournamentLobby";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PlusCircle, Trophy } from "lucide-react";

export function AdminDashboard({ initialTournaments }: { initialTournaments: Tournament[] }) {
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);

  if (selectedTournament) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
        <Button variant="outline" onClick={() => setSelectedTournament(null)} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Button>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-3xl font-bold">{selectedTournament.title}</h1>
                <p className="text-muted-foreground">{selectedTournament.description}</p>
            </div>
            <div className="flex gap-2">
                <span className="px-3 py-1 bg-secondary rounded-full text-sm font-medium border border-secondary-foreground/10">
                    Status: {selectedTournament.status.replace("_", " ").toUpperCase()}
                </span>
            </div>
        </div>

        <TournamentLobby tournamentId={selectedTournament.id} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <Trophy className="w-8 h-8 text-primary" />
                Tournament Admin
            </h1>
            <p className="text-muted-foreground mt-1">Manage your coding battles and student brackets.</p>
        </div>
      </div>

      <Tabs defaultValue="list" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="list">My Tournaments</TabsTrigger>
          <TabsTrigger value="create">Create New</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="mt-6">
          <TournamentList tournaments={initialTournaments} onSelect={setSelectedTournament} />
        </TabsContent>
        <TabsContent value="create" className="mt-6">
          <CreateTournamentForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}
