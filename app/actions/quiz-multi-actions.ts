"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function submitMultiQuestionQuiz(
  lessonId: string,
  courseId: string,
  score: number,
  totalScore: number
) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Authentication required to submit quiz.");
  }

  try {
    const isPassed = score === totalScore; // Requires perfect score to pass, or logic can be adjusted

    const { error: upsertError } = await supabase
      .from("lesson_progress")
      .upsert(
        {
          user_id: user.id,
          lesson_id: lessonId,
          score: score, // Assuming score column exists or we just save progress
        },
        { onConflict: "user_id, lesson_id" }
      );

    if (upsertError) {
        // If score column doesn't exist, fallback to simple progress insert
        const { error: fallbackError } = await supabase
          .from("lesson_progress")
          .upsert(
            {
              user_id: user.id,
              lesson_id: lessonId
            },
            { onConflict: "user_id, lesson_id" }
          );
        if (fallbackError) throw new Error("Failed to save your quiz result.");
    }

    if (isPassed) {
      const xpResult = await supabase.rpc("increment_xp", {
        user_id_param: user.id,
        xp_to_add: 10,
      });
      if (xpResult.error) {
        // Retry once before giving up
        const xpRetry = await supabase.rpc("increment_xp", {
          user_id_param: user.id,
          xp_to_add: 10,
        });
        if (xpRetry.error) {
          console.error("XP increment failed after retry:", xpRetry.error);
        }
      }
    }

    revalidatePath(`/classroom/${courseId}`);
    return { success: true };
  } catch (error: any) {
    console.error("Quiz submission error:", error);
    return { success: false, message: error.message };
  }
}
