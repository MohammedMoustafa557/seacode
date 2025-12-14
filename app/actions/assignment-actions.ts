"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

interface AssignmentSubmissionResult {
  success: boolean;
  message: string;
  xpAwarded?: number;
}

export async function submitAssignment(
  lessonId: string,
  courseId: string,
  submissionContent: string
): Promise<AssignmentSubmissionResult> {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookies().getAll() } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: "Authentication required." };
  }

  if (!submissionContent || submissionContent.trim().length < 10) {
    return { success: false, message: "Submission content is too short." };
  }

  try {
    // 1. Insert the submission content
    const { error: submissionError } = await supabase
      .from("assignment_submissions")
      .insert({
        user_id: user.id,
        lesson_id: lessonId,
        course_id: courseId,
        content: submissionContent,
      });

    if (submissionError) {
      if (submissionError.code === "23505") {
        // Handle unique constraint violation
        return {
          success: false,
          message: "You have already submitted an assignment for this lesson.",
        };
      }
      throw new Error(`Failed to save submission: ${submissionError.message}`);
    }

    // 2. Update the lesson_completions table
    await supabase.from("lesson_completions").upsert(
      {
        user_id: user.id,
        lesson_id: lessonId,
        course_id: courseId,
        assignment_submitted_at: new Date().toISOString(),
      },
      { onConflict: "user_id, lesson_id" }
    );

    // 3. Award XP for submission
    const xpAwarded = 25; // Award 25 XP for submitting an assignment
    await supabase.rpc("increment_xp", {
      user_id_param: user.id,
      xp_to_add: xpAwarded,
    });

    revalidatePath(`/classroom/${courseId}`);

    return {
      success: true,
      message: "Assignment submitted successfully!",
      xpAwarded,
    };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}
