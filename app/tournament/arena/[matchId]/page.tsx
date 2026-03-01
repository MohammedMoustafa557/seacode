import { createClient } from "@/utils/supabase/server";
import { ArenaClient } from "@/components/tournament/arena/ArenaClient";
import { redirect } from "next/navigation";
import { getMatch, getMatchChallenge, getTournamentMatches } from "@/app/tournament/actions";
export const dynamic = "force-dynamic";

type Params = Promise<{ matchId: string }>;

export default async function ArenaPage(props: { params: Params }) {
    const params = await props.params;
    const { matchId } = params;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    const match = await getMatch(matchId);
    if (!match) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-destructive">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-2">404</h1>
                    <p>Match not found or invalid.</p>
                </div>
            </div>
        );
    }


    const challenge = await getMatchChallenge(matchId);
    if (!challenge) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-destructive">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-2">Error</h1>
                    <p>Challenge data is missing for this tournament.</p>
                </div>
            </div>
        );
    }


    const { data: tournament } = await supabase
        .from("tournaments")
        .select("timer_end")
        .eq("id", match.tournament_id)
        .maybeSingle();


    const allMatches = await getTournamentMatches(match.tournament_id);

    return (
        <ArenaClient
            matchId={matchId}
            initialMatch={match}
            currentUserId={user.id}
            challenge={challenge}
            timerEnd={tournament?.timer_end || null}
            allMatches={allMatches}
        />
    );
}