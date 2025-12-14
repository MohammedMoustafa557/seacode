"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

interface QuizSubmissionResult {
  isCorrect: boolean;
  correctAnswerId: string | null;
  message: string;
  xpAwarded?: number;
}

export async function submitQuizAnswer(
  lessonId: string,
  courseId: string,
  selectedAnswerId: string
): Promise<QuizSubmissionResult> {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookies().getAll() } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Authentication required to submit an answer.");
  }

  try {
    // 1. Fetch the lesson to get the correct answer
    const { data: lesson, error: lessonError } = await supabase
      .from("lessons")
      .select("quiz_correct_answer")
      .eq("id", lessonId)
      .single();

    if (lessonError || !lesson) {
      throw new Error("Lesson not found or could not be fetched.");
    }

    const isCorrect = lesson.quiz_correct_answer === selectedAnswerId;
    const xpAwarded = isCorrect ? 10 : 0; // Award 10 XP for a correct answer

    // 2. Record the attempt in the lesson_completions table
    const { error: upsertError } = await supabase
      .from("lesson_completions")
      .upsert(
        {
          user_id: user.id,
          lesson_id: lessonId,
          course_id: courseId,
          quiz_passed: isCorrect,
          completed_at: new Date().toISOString(),
        },
        { onConflict: "user_id, lesson_id" }
      );

    if (upsertError) throw new Error("Failed to save your quiz result.");

    // 3. If correct, award XP
    if (isCorrect) {
      await supabase.rpc("increment_xp", {
        user_id_param: user.id,
        xp_to_add: xpAwarded,
      });
    }

    revalidatePath(`/classroom/${courseId}`);

    return {
      isCorrect,
      correctAnswerId: lesson.quiz_correct_answer,
      message: isCorrect ? "Correct!" : "Incorrect answer.",
      xpAwarded,
    };
  } catch (error: any) {
    return { isCorrect: false, correctAnswerId: null, message: error.message };
  }
}
