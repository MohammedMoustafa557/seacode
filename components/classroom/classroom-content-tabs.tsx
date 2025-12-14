"use client";

import { useState, useMemo, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { submitQuizAnswer } from "@/app/actions/quiz-actions";
import { submitAssignment } from "@/app/actions/assignment-actions";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FileText,
  HelpCircle,
  ClipboardCheck,
  Loader2,
  CheckCircle,
  XCircle,
} from "lucide-react";

// استخدام نفس أنواع البيانات من ملف course-builder لضمان التوافق
interface QuizOption {
  id: string;
  text: string;
}

interface Lesson {
  id: string; // ID مطلوب الآن للـ Server Action
  title: string;
  pdf_url?: string | null;
  has_quiz?: boolean;
  has_assignment?: boolean;
  quiz_question?: string | null;
  quiz_options?: QuizOption[] | null;
  quiz_correct_answer?: string | null;
  assignment_description?: string | null;
}

interface LessonCompletionStatus {
  quiz_passed: boolean | null;
  assignment_submitted_at: string | null;
}

interface ClassroomContentTabsProps {
  lesson: Lesson;
  courseId: string; // ID الكورس مطلوب للـ Server Action
  lessonCompletion: LessonCompletionStatus | null;
}

export function ClassroomContentTabs({
  lesson,
  courseId,
  lessonCompletion,
}: ClassroomContentTabsProps) {
  const { toast } = useToast();

  // Quiz State
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizStatus, setQuizStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle");
  const [correctAnswerId, setCorrectAnswerId] = useState<string | null>(null);

  // Assignment State
  const [assignmentContent, setAssignmentContent] = useState("");
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);
  const [isAssignmentSubmitted, setIsAssignmentSubmitted] = useState(false);

  useEffect(() => {
    // Reset component state when the lesson changes to prevent stale data
    setSelectedAnswer(null);
    setQuizStatus("idle");
    setCorrectAnswerId(null);
    setAssignmentContent("");
    setIsAssignmentSubmitted(false);

    // Then, apply the status for the *current* lesson from props
    if (lessonCompletion?.quiz_passed) {
      setQuizStatus("correct");
    }
    if (lessonCompletion?.assignment_submitted_at) {
      setIsAssignmentSubmitted(true);
    }
  }, [lesson.id, lessonCompletion]); // Re-run when lesson ID or its completion status changes

  // حساب التبويبات المتاحة بناءً على بيانات الدرس
  const availableTabs = useMemo(() => {
    const tabs = [];
    if (lesson.pdf_url) tabs.push("pdf");
    if (lesson.has_quiz) tabs.push("quiz");
    if (lesson.has_assignment) tabs.push("assignment");
    return tabs;
  }, [lesson.pdf_url, lesson.has_quiz, lesson.has_assignment]);

  // إذا لم يكن هناك أي محتوى إضافي، لا يتم عرض أي شيء
  if (availableTabs.length === 0) {
    return null;
  }

  const handleQuizSubmit = async () => {
    if (!selectedAnswer) return;

    setIsSubmittingQuiz(true);
    try {
      const result = await submitQuizAnswer(
        lesson.id,
        courseId,
        selectedAnswer
      );

      setCorrectAnswerId(result.correctAnswerId);

      if (result.isCorrect) {
        setQuizStatus("correct");
        toast({
          title: "Correct Answer! 🎉",
          description: `You've earned ${result.xpAwarded || 0} XP.`,
        });
      } else {
        setQuizStatus("incorrect");
        toast({
          title: "Not Quite",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Submission Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleAssignmentSubmit = async () => {
    if (!assignmentContent.trim()) {
      toast({
        title: "Empty Submission",
        description: "Please write your submission before submitting.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmittingAssignment(true);
    try {
      const result = await submitAssignment(
        lesson.id,
        courseId,
        assignmentContent
      );

      if (result.success) {
        setIsAssignmentSubmitted(true);
        toast({
          title: "Assignment Submitted! 👍",
          description: `Great work! You've earned ${result.xpAwarded || 0} XP.`,
        });
      } else {
        toast({
          title: "Submission Failed",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  return (
    <Tabs defaultValue={availableTabs[0]} className="w-full mt-6">
      <TabsList className={`grid w-full grid-cols-${availableTabs.length}`}>
        {availableTabs.includes("pdf") && (
          <TabsTrigger value="pdf">
            <FileText className="w-4 h-4 mr-2" />
            PDF Document
          </TabsTrigger>
        )}
        {availableTabs.includes("quiz") && (
          <TabsTrigger value="quiz">
            <HelpCircle className="w-4 h-4 mr-2" />
            Quiz
          </TabsTrigger>
        )}
        {availableTabs.includes("assignment") && (
          <TabsTrigger value="assignment">
            <ClipboardCheck className="w-4 h-4 mr-2" />
            Assignment
          </TabsTrigger>
        )}
      </TabsList>

      {/* محتوى ملف PDF */}
      {availableTabs.includes("pdf") && (
        <TabsContent value="pdf">
          <Card className="overflow-hidden">
            <CardContent className="p-0" style={{ height: "75vh" }}>
              <iframe
                src={lesson.pdf_url!}
                className="w-full h-full border-0"
                title={`${lesson.title} PDF`}
              />
            </CardContent>
          </Card>
        </TabsContent>
      )}

      {/* محتوى الاختبار (Quiz) */}
      {availableTabs.includes("quiz") && (
        <TabsContent value="quiz">
          <Card>
            <CardHeader>
              <CardTitle>Lesson Quiz</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-lg font-semibold">{lesson.quiz_question}</p>
              <RadioGroup
                onValueChange={setSelectedAnswer}
                value={selectedAnswer ?? undefined}
                disabled={quizStatus === "correct"}
              >
                {lesson.quiz_options?.map((option) => (
                  <div
                    key={option.id}
                    className={cn(
                      "flex items-center space-x-3 p-3 border rounded-md transition-colors",
                      quizStatus === "idle" &&
                        "has-[:checked]:bg-primary/10 has-[:checked]:border-primary",
                      quizStatus !== "idle" &&
                        option.id === correctAnswerId &&
                        "bg-green-100 border-green-400 dark:bg-green-900/50 dark:border-green-700",
                      quizStatus === "incorrect" &&
                        option.id === selectedAnswer &&
                        option.id !== correctAnswerId &&
                        "bg-red-100 border-red-400 dark:bg-red-900/50 dark:border-red-700"
                    )}
                  >
                    <RadioGroupItem
                      value={option.id}
                      id={option.id}
                      disabled={quizStatus === "correct"}
                    />
                    <Label
                      htmlFor={option.id}
                      className={cn(
                        "flex-1 text-base",
                        quizStatus === "correct"
                          ? "cursor-default"
                          : "cursor-pointer"
                      )}
                    >
                      {option.text}
                    </Label>
                    {quizStatus !== "idle" && option.id === correctAnswerId && (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                    {quizStatus === "incorrect" &&
                      option.id === selectedAnswer &&
                      option.id !== correctAnswerId && (
                        <XCircle className="h-5 w-5 text-red-600" />
                      )}
                  </div>
                ))}
              </RadioGroup>
              <Button
                onClick={handleQuizSubmit}
                disabled={
                  !selectedAnswer ||
                  isSubmittingQuiz ||
                  quizStatus === "correct"
                }
                className="w-full sm:w-auto"
              >
                {isSubmittingQuiz && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {quizStatus === "correct"
                  ? "Completed"
                  : isSubmittingQuiz
                  ? "Submitting..."
                  : "Submit Answer"}
              </Button>

              {quizStatus === "correct" && (
                <div className="mt-4 p-3 rounded-md bg-green-100 border border-green-300 text-green-800 dark:bg-green-900/50 dark:border-green-700 dark:text-green-200">
                  <p className="font-bold">
                    Correct! You've mastered this concept.
                  </p>
                </div>
              )}
              {quizStatus === "incorrect" && (
                <div className="mt-4 p-3 rounded-md bg-red-100 border border-red-300 text-red-800 dark:bg-red-900/50 dark:border-red-700 dark:text-red-200">
                  <p className="font-bold">
                    Not quite right. The correct answer is highlighted in green.
                    Review the material and try again.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      )}

      {/* محتوى الواجب (Assignment) */}
      {availableTabs.includes("assignment") && (
        <TabsContent value="assignment">
          <Card>
            <CardHeader>
              <CardTitle>Lesson Assignment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <p>{lesson.assignment_description}</p>
              </div>
              <div className="space-y-2 pt-4">
                <Label
                  htmlFor="assignment-submission"
                  className="font-semibold"
                >
                  {isAssignmentSubmitted
                    ? "Your Submission"
                    : "Submit Your Assignment"}
                </Label>
                <Textarea
                  id="assignment-submission"
                  placeholder="Paste your code, link to your project, or write your answer here..."
                  className="min-h-[150px]"
                  value={assignmentContent}
                  onChange={(e) => setAssignmentContent(e.target.value)}
                  disabled={isSubmittingAssignment || isAssignmentSubmitted}
                />
              </div>
              <Button
                className="w-full sm:w-auto"
                onClick={handleAssignmentSubmit}
                disabled={isSubmittingAssignment || isAssignmentSubmitted}
              >
                {isSubmittingAssignment && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {isAssignmentSubmitted
                  ? "Submitted"
                  : isSubmittingAssignment
                  ? "Submitting..."
                  : "Submit Assignment"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      )}
    </Tabs>
  );
}
