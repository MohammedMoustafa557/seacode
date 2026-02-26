import { LobbyView } from "@/components/tournament/LobbyView";
import { getTournaments } from "@/app/tournament/actions";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function TournamentPage() {
  const tournaments = await getTournaments();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let joinedIds: string[] = [];
  if (user) {
    const { data } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", user.id);

    if (data) {
      joinedIds = data.map(d => d.tournament_id);
    }
  }

  return (
    <div className="container mx-auto py-12 px-4">
      <div className="mb-8 animate-in slide-in-from-top duration-500">
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-2 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
          Battle Arena
        </h1>
        <p className="text-xl text-muted-foreground">
          Join live coding tournaments and prove your skills.
        </p>
      </div>

      <div className="animate-in fade-in delay-150 duration-500">
        <LobbyView initialTournaments={tournaments} initialJoinedIds={joinedIds} />
      </div>
    </div>
  );
}
