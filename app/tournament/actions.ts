"use server";
import { generateChallenge } from "./ai-actions";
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
// 4. Generate Bracket (Start Tournament)
// 4. Generate Bracket (Start Tournament)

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
// 6. Get My Active Match in Tournament
export async function getMyMatch(tournamentId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", tournamentId)
        .or(`player1_id.eq.${user.id},player2_id.eq.${user.id}`)
        .neq("status", "finished")
        .maybeSingle();

    if (error) {
        console.error("🔥 Match Search Error:", error);
        return null;
    }
    return data;
}



// 8. Submit Match Result (Win)
// 8. Submit Match Result (Win) & Start Next Match
// 4. Generate Bracket (Start Tournament)
export async function generateBracket(tournamentId: string) {
    try {
        const supabase = await createClient();

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: "Unauthorized: Please log in again." };

        // 👈 هنجيب السؤال الأساسي للبطولة عشان نحطه في الماتشات
        const { data: tourney } = await supabase.from("tournaments").select("challenge_data").eq("id", tournamentId).single();

        const { data: participants, error: pError } = await supabase
            .from("tournament_participants")
            .select("user_id, id")
            .eq("tournament_id", tournamentId)
            .eq("status", "registered");

        if (pError || !participants || participants.length < 2) return { error: "Not enough participants" };

        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const matches = [];

        for (let i = 0; i < shuffled.length; i += 2) {
            const p1 = shuffled[i];
            const p2 = shuffled[i + 1] || null;

            matches.push({
                tournament_id: tournamentId,
                round_number: 1,
                player1_id: p1.user_id,
                player2_id: p2 ? p2.user_id : null,
                status: i === 0 ? "in_progress" : "pending",
                start_time: i === 0 ? new Date().toISOString() : null,
                challenge_data: tourney?.challenge_data // 👈 بنحفظ السؤال جوه الماتش نفسه
            });
        }

        const { error: matchError } = await supabase.from("tournament_matches").insert(matches);
        if (matchError) throw new Error(matchError.message);

        await supabase.from("tournaments").update({ status: "in_progress", start_time: new Date().toISOString() }).eq("id", tournamentId);

        revalidatePath(`/tournament/admin`);
        revalidatePath(`/tournament`);
        return { success: true };

    } catch (error: any) {
        return { error: error.message || "Internal Server Error" };
    }
}

// 7. Get Match Challenge (بدل getChallengeData القديمة)
export async function getMatchChallenge(matchId: string) {
    const supabase = await createClient();
    const { data } = await supabase
        .from("tournament_matches")
        .select("challenge_data")
        .eq("id", matchId)
        .maybeSingle();

    return data?.challenge_data as ChallengeData;
}



// 8. Submit Match Result & Auto-Start Next Match
export async function submitMatchResult(matchId: string, winnerId: string) {
    const supabase = await createClient();

    // 1. تحديث الماتش الحالي كأنه خلص — optimistic lock: only update if still in_progress
    const { data: currentMatch, error: updateError } = await supabase
        .from("tournament_matches")
        .update({
            status: "finished",
            winner_id: winnerId,
            end_time: new Date().toISOString(),
        })
        .eq("id", matchId)
        .eq("status", "in_progress")
        .select()
        .single();

    if (updateError) return { success: false, error: updateError.message };

    // 2. توزيع النقاط (25 نقطة للفائز)
    await supabase.rpc('increment_user_xp', { user_id: winnerId, amount: 25 });

    // 3. 🚀 أهم خطوة: البحث عن الماتش التالي في نفس البطولة
    const { data: nextMatch } = await supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", currentMatch.tournament_id)
        .eq("status", "pending")
        .order("created_at", { ascending: true }) // نجيب أول واحد في الطابور
        .limit(1)
        .maybeSingle();

    if (nextMatch) {
        // توليد سؤال جديد للماتش اللي جاي عشان ميبقاش نفس السؤال
        const aiResponse = await generateChallenge("JavaScript logic and arrays");
        const newChallenge = aiResponse.success ? aiResponse.data : currentMatch.challenge_data;

        // تفعيل الماتش التالي فوراً — optimistic lock: only start if still pending
        await supabase
            .from("tournament_matches")
            .update({
                status: "in_progress",
                start_time: new Date().toISOString(),
                challenge_data: newChallenge
            })
            .eq("id", nextMatch.id)
            .eq("status", "pending");

        console.log("Next match started:", nextMatch.id);
    }

    revalidatePath(`/tournament/arena/${matchId}`);
    return { success: true };
}
// دالة إنهاء الماتش إجبارياً عند انتهاء الوقت
export async function handleMatchTimeout(matchId: string) {
    const supabase = await createClient();

    const { data: matchCheck } = await supabase
        .from("tournament_matches")
        .select("status, tournament_id, challenge_data")
        .eq("id", matchId)
        .maybeSingle();

    // لو الماتش خلصان أصلاً، منعملش حاجة
    if (!matchCheck || matchCheck.status === 'finished') {
        return { success: true, nextMatchId: null };
    }

    // 1. قفل الماتش الحالي بدون فايز (Time Over) — optimistic lock
    await supabase.from("tournament_matches").update({
        status: "finished",
        end_time: new Date().toISOString()
    }).eq("id", matchId).eq("status", "in_progress");

    // 2. البحث عن الماتش التالي
    const { data: nextMatch } = await supabase
        .from("tournament_matches")
        .select("id")
        .eq("tournament_id", matchCheck.tournament_id)
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (nextMatch) {
        console.log(`⏱️ Time is up! Auto-starting next match: ${nextMatch.id}`);

        // استدعاء دالة الذكاء الاصطناعي (أو استخدام السؤال القديم لو فشلت)
        const aiResponse = await generateChallenge("JavaScript logical problem");
        const newChallengeData = aiResponse?.success ? aiResponse.data : matchCheck.challenge_data;

        await supabase.from("tournament_matches").update({
            status: "in_progress",
            start_time: new Date().toISOString(),
            challenge_data: newChallengeData
        }).eq("id", nextMatch.id).eq("status", "pending");

        revalidatePath(`/tournament/arena/${nextMatch.id}`);
        revalidatePath(`/tournament/arena/${matchId}`);

        // 👈 التعديل هنا: نرجع الـ ID عشان المتصفح ينقل اللاعبين
        return { success: true, nextMatchId: nextMatch.id };
    }

    revalidatePath(`/tournament/arena/${matchId}`);
    return { success: true, nextMatchId: null };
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
// 10. Get Live/Active Match for Spectators
export async function getLiveMatch(tournamentId: string) {
    const supabase = await createClient();

    // 1. بندور على الماتش اللي شغال دلوقتي
    const { data: liveMatch } = await supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", tournamentId)
        .eq("status", "in_progress")
        .maybeSingle();

    if (liveMatch) return liveMatch;

    // 2. لو مفيش حاجة شغالة، نجيب أول ماتش في الانتظار (عشان الناس تتجمع فيه)
    const { data: nextMatch } = await supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", tournamentId)
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    return nextMatch;
}

// 11. Get ALL Matches for the Bracket Sidebar
export async function getTournamentMatches(tournamentId: string) {
    const supabase = await createClient();
    const { data } = await supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", tournamentId)
        .order("created_at", { ascending: true }); // ترتيب حسب وقت الإنشاء (الجولات)

    return data || [];
}

