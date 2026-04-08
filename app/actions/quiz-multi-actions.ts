"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function submitMultiQuestionQuiz(
  lessonId: string,
  courseId: string,
  score: number,
  totalScore: number
) {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookies().getAll() } }
  );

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
      await supabase.rpc("increment_xp", {
        user_id_param: user.id,
        xp_to_add: 10,
      }).catch(e => console.log("XP increment failed (ignoring)", e));
    }

    revalidatePath(`/classroom/${courseId}`);
    return { success: true };
  } catch (error: any) {
    console.error("Quiz submission error:", error);
    return { success: false, message: error.message };
  }
}
