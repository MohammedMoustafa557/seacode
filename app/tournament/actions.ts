"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { ChallengeData, Tournament, TournamentMatch } from "@/components/tournament/types";

// 1. Create Tournament
export async function createTournament(data: {
  title: string;
  description: string;
  start_time: string;
  timer_end: string;
  challenge_data: ChallengeData;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("tournaments").insert({
    instructor_id: user.id,
    title: data.title,
    description: data.description,
    start_time: data.start_time,
    timer_end: data.timer_end,
    status: "pending",
    challenge_data: data.challenge_data,
  });

  if (error) {
    console.error("Create Tournament Error:", error);
    return { error: error.message };
  }

  revalidatePath("/tournament");
  revalidatePath("/tournament/admin");
  return { success: true };
}

// 2. Get Active Tournaments
export async function getTournaments() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tournaments")
    .select("*")
    .neq("status", "finished") // Only show active/pending
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Get Tournaments Error:", error);
    return [];
  }
  return data as Tournament[];
}

// 3. Join Tournament
export async function joinTournament(tournamentId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  // Check if already joined
  const { data: existing } = await supabase
    .from("tournament_participants")
    .select("id")
    .eq("tournament_id", tournamentId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) return { error: "Already registered" };

  const { error } = await supabase.from("tournament_participants").insert({
    tournament_id: tournamentId,
    user_id: user.id,
    status: "registered",
    score: 0,
  });

  if (error) return { error: error.message };

  revalidatePath(`/tournament`);
  return { success: true };
}

// 4. Generate Bracket (Start Tournament)
export async function generateBracket(tournamentId: string) {
  const supabase = await createClient();

  // 1. Get participants
  const { data: participants } = await supabase
    .from("tournament_participants")
    .select("user_id, id")
    .eq("tournament_id", tournamentId)
    .eq("status", "registered");

  if (!participants || participants.length < 2) {
    return { error: "Not enough participants (need at least 2)" };
  }

  // 2. Shuffle
  const shuffled = [...participants].sort(() => Math.random() - 0.5);

  // 3. Create matches
  const matches = [];
  for (let i = 0; i < shuffled.length; i += 2) {
    const p1 = shuffled[i];
    const p2 = shuffled[i + 1] || null;

    matches.push({
      tournament_id: tournamentId,
      round_number: 1,
      player1_id: p1.user_id,
      player2_id: p2 ? p2.user_id : null, // If odd, p2 is null (Bye)
      status: "pending",
      start_time: new Date().toISOString(),
    });
  }

  const { error: matchError } = await supabase.from("tournament_matches").insert(matches);
  if (matchError) return { error: matchError.message };

  // 4. Update tournament status
  const { error: tourneyError } = await supabase
    .from("tournaments")
    .update({ status: "in_progress", start_time: new Date().toISOString() })
    .eq("id", tournamentId);

  if (tourneyError) return { error: tourneyError.message };

  revalidatePath(`/tournament/admin`);
  revalidatePath(`/tournament`);
  return { success: true };
}

// 5. Get Match Details
export async function getMatch(matchId: string) {
  const supabase = await createClient();
  const { data: match, error } = await supabase
    .from("tournament_matches")
    .select("*")
    .eq("id", matchId)
    .maybeSingle();

  if (error || !match) return null;

  return match as TournamentMatch;
}

// 6. Get My Active Match in Tournament
export async function getMyMatch(tournamentId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from("tournament_matches")
        .select("id")
        .eq("tournament_id", tournamentId)
        .or(`player1_id.eq.${user.id},player2_id.eq.${user.id}`)
        .neq("status", "finished")
        .maybeSingle();

    if (error) return null;
    return data;
}

// 7. Get Challenge Data
export async function getChallengeData(tournamentId: string) {
    const supabase = await createClient();
    const { data } = await supabase
        .from("tournaments")
        .select("challenge_data")
        .eq("id", tournamentId)
        .maybeSingle();

    return data?.challenge_data as ChallengeData;
}

// 8. Submit Match Result (Win)
export async function submitMatchResult(matchId: string, winnerId: string) {
    const supabase = await createClient();

    // Check if match is already finished to prevent double scoring
    const { data: matchCheck } = await supabase
        .from("tournament_matches")
        .select("status, tournament_id")
        .eq("id", matchId)
        .maybeSingle();

    if (!matchCheck || matchCheck.status === 'finished') {
        return { error: "Match already finished" };
    }

    // Update Match
    const { error: matchError } = await supabase
        .from("tournament_matches")
        .update({
            winner_id: winnerId,
            status: "finished",
            end_time: new Date().toISOString()
        })
        .eq("id", matchId);

    if (matchError) return { error: matchError.message };

    // Update Winner Score (+25)
    // We do manual fetch + update as RPC might not exist
    const { data: participant } = await supabase
        .from("tournament_participants")
        .select("score")
        .eq("user_id", winnerId)
        .eq("tournament_id", matchCheck.tournament_id)
        .maybeSingle();

    if (participant) {
        await supabase
        .from("tournament_participants")
        .update({ score: (participant.score || 0) + 25, status: 'winner' })
        .eq("user_id", winnerId)
        .eq("tournament_id", matchCheck.tournament_id);
    }

    revalidatePath(`/tournament/arena/${matchId}`);
    return { success: true };
}

// 9. Get User Status in Tournament
export async function getParticipantStatus(tournamentId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await supabase
        .from("tournament_participants")
        .select("status")
        .eq("tournament_id", tournamentId)
        .eq("user_id", user.id)
        .maybeSingle();

    return data?.status;
}
