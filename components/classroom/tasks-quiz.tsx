"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle2, XCircle, RefreshCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { submitMultiQuestionQuiz } from "@/app/actions/quiz-multi-actions";
import { useAuth } from "@/contexts/auth-context";

interface Option {
  id: string;
  text: string;
}

interface Question {
  id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'text' | 'code' | 'file_upload';
  options: Option[] | string; // قد تأتي كـ JSON أو نص
  correct_answer: string;
  sort_order: number;
}

export function TasksQuiz({ lessonId, courseId }: { lessonId: string, courseId: string }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previousAttempt, setPreviousAttempt] = useState<boolean>(false);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    async function fetchQuestions() {
      if (!user) return;
      try {
        setLoading(true);

        // Check if student already completed this lesson's quiz
        const { data: progressData } = await supabase
          .from("lesson_progress")
          .select("id, score")
          .eq("lesson_id", lessonId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (progressData) {
            setPreviousAttempt(true);
            setSubmitted(true);
            if (progressData.score !== undefined && progressData.score !== null) {
                setScore(progressData.score);
            }
        }

        const { data, error } = await supabase
            .from("quiz_questions")
            .select("*")
            .eq("lesson_id", lessonId)
            .order("sort_order", { ascending: true });

        if (error) {
          console.error("Error fetching quiz:", error);
          throw error;
        }

        console.log("Raw Questions Data:", data);

        if (data) {
          // تصحيح هيكل البيانات (لضمان أن options مصفوفة دائماً)
          const formattedQuestions = data.map((q: any) => ({
            ...q,
            options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options
          }));
          setQuestions(formattedQuestions);
        }
      } catch (error) {
        console.error("Failed to load questions:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchQuestions();
  }, [lessonId]);

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async () => {
    if (isSubmitting || previousAttempt) return;
    setIsSubmitting(true);

    let calculatedScore = 0;
    let totalScore = 0;

    questions.forEach((q) => {
      // حساب الدرجات للأسئلة الاختيارية فقط حالياً
      if (q.question_type === 'multiple_choice' || !q.question_type) {
        totalScore++;
        if (answers[q.id] === q.correct_answer) {
          calculatedScore++;
        }
      }
    });

    setScore(calculatedScore);

    try {
        await submitMultiQuestionQuiz(lessonId, courseId, calculatedScore, totalScore);
        setSubmitted(true);
        setPreviousAttempt(true); // Lock it
        if (calculatedScore === totalScore && totalScore > 0) {
          toast({
            title: "Perfect Score! 🎉",
            description: "You answered all questions correctly.",
            className: "bg-green-500 text-white border-none",
          });
        } else {
          toast({
            title: "Quiz Completed",
            description: `You scored ${calculatedScore} out of ${totalScore}.`,
          });
        }
    } catch (error: any) {
        toast({ title: "Submission Error", description: error.message, variant: "destructive" });
    } finally {
        setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
        <div className="flex justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
    );
  }

  if (questions.length === 0) {
    return (
        <div className="text-center p-6 border border-dashed rounded-lg text-muted-foreground">
          <p>No questions found for this quiz.</p>
          <p className="text-xs mt-2 text-red-400">(Debug: Check DB Lesson ID matching)</p>
        </div>
    );
  }

  return (
      <div className="space-y-8 animate-in fade-in duration-500">
        {questions.map((q, index) => (
            <Card key={q.id} className="p-6 border-l-4 border-l-primary/50">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-start gap-2">
              <span className="text-muted-foreground text-base mt-0.5">
                {index + 1}.
              </span>
                  {q.question_text}
                </h3>

                {/* عرض حسب نوع السؤال */}
                {(!q.question_type || q.question_type === 'multiple_choice') && Array.isArray(q.options) && (
                    <RadioGroup
                        value={answers[q.id]}
                        onValueChange={(val) => !submitted && handleAnswerChange(q.id, val)}
                        className="space-y-3 mt-4"
                    >
                      {q.options.map((opt) => {
                        const isSelected = answers[q.id] === opt.id;
                        const isCorrect = q.correct_answer === opt.id;
                        const showResult = submitted;

                        let itemClass = "flex items-center space-x-3 p-3 rounded-lg border transition-all ";

                        if (showResult) {
                          if (isCorrect) itemClass += "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800";
                          else if (isSelected && !isCorrect) itemClass += "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800";
                          else itemClass += "opacity-50";
                        } else {
                          itemClass += isSelected ? "border-primary bg-primary/5" : "hover:bg-accent";
                        }

                        return (
                            <div key={opt.id} className={itemClass}>
                              <RadioGroupItem value={opt.id} id={`${q.id}-${opt.id}`} disabled={submitted} />
                              <Label
                                  htmlFor={`${q.id}-${opt.id}`}
                                  className="flex-1 cursor-pointer font-normal"
                              >
                                {opt.text}
                              </Label>
                              {showResult && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                              {showResult && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-500" />}
                            </div>
                        );
                      })}
                    </RadioGroup>
                )}

                {q.question_type === 'text' && (
                    <div className="space-y-2">
                      <Textarea
                          placeholder="Type your answer here..."
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          disabled={submitted}
                      />
                      {submitted && <p className="text-xs text-muted-foreground">Self-assessment required for text answers.</p>}
                    </div>
                )}

                {/* أنواع أخرى يمكن إضافتها هنا */}
              </div>
            </Card>
        ))}

        <div className="flex items-center justify-between pt-4 border-t">
          {submitted ? (
              <div className="flex items-center gap-4">
                <div className="text-lg font-bold">
                  {previousAttempt && Object.keys(answers).length === 0 && score === 0 ? (
                      <span className="text-green-600">Quiz Completed</span>
                  ) : (
                      <>Score: <span className={score === questions.length ? "text-green-600" : "text-primary"}>{score}/{questions.filter(q => q.question_type === 'multiple_choice' || !q.question_type).length}</span></>
                  )}
                </div>
              </div>
          ) : (
              <Button onClick={handleSubmit} className="w-full sm:w-auto px-8" disabled={Object.keys(answers).length < questions.length || isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Submit Answers"}
              </Button>
          )}
        </div>
      </div>
  );
}