"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Tournament } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RegistrationForm } from "@/components/tournament/registration-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function TournamentPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTournaments = async () => {
      const { data, error } = await supabase
        .from("tournaments")
        .select("*")
        .eq("status", "open")
        .order("start_time", { ascending: true });

      if (data) setTournaments(data as unknown as Tournament[]);
      setLoading(false);
    };

    fetchTournaments();
  }, []);

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Coding Tournaments</h1>
        <Link href="/tournament/dashboard">
          <Button variant="outline">Instructor Dashboard</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.length === 0 ? (
             <p className="text-muted-foreground col-span-full text-center">No open tournaments at the moment.</p>
          ) : (
             tournaments.map((tournament) => (
                <Card key={tournament.id}>
                  <CardHeader>
                    <CardTitle>{tournament.title}</CardTitle>
                    <CardDescription>{new Date(tournament.start_time).toLocaleString()}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-4">{tournament.description}</p>
                    <RegistrationForm tournamentId={tournament.id} />
                  </CardContent>
                </Card>
             ))
          )}
        </div>
      )}
    </div>
  );
}
