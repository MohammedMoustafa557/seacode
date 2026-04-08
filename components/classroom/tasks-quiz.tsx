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

  const totalQuestions = questions.filter(q => q.question_type === 'multiple_choice' || !q.question_type).length;

  if (previousAttempt) {
      const isPerfect = score === totalQuestions && totalQuestions > 0;
      return (
          <div className="flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-500">
              <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-xl ${isPerfect ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-primary to-indigo-600'}`}>
                 <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-3xl font-bold mb-2">Quiz Completed!</h2>
              <p className="text-muted-foreground mb-8 text-lg">You have already submitted this quiz.</p>

              <Card className="w-full max-w-sm overflow-hidden border-2 shadow-lg">
                  <div className="bg-muted/50 p-4 border-b">
                      <p className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Final Score</p>
                  </div>
                  <div className="p-8 flex items-baseline justify-center gap-2">
                      <span className={`text-6xl font-black ${isPerfect ? 'text-green-500' : 'text-primary'}`}>{score}</span>
                      <span className="text-2xl text-muted-foreground font-medium">/ {totalQuestions}</span>
                  </div>
              </Card>
          </div>
      )
  }

  return (
      <div className="space-y-8 animate-in fade-in duration-500">
        {questions.map((q, index) => (
            <Card key={q.id} className="p-6 border-l-4 border-l-primary/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-start gap-2 leading-relaxed">
              <span className="text-muted-foreground text-base mt-0.5 min-w-[24px]">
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

                        let itemClass = "flex items-center space-x-3 p-4 rounded-xl border transition-all ";

                        if (showResult) {
                          if (isCorrect) itemClass += "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800";
                          else if (isSelected && !isCorrect) itemClass += "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800";
                          else itemClass += "opacity-50";
                        } else {
                          itemClass += isSelected ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-accent/50 cursor-pointer";
                        }

                        return (
                            <div key={opt.id} className={itemClass}>
                              <RadioGroupItem value={opt.id} id={`${q.id}-${opt.id}`} disabled={submitted} className={isSelected ? "text-primary border-primary" : ""} />
                              <Label
                                  htmlFor={`${q.id}-${opt.id}`}
                                  className="flex-1 cursor-pointer font-medium text-base leading-relaxed"
                              >
                                {opt.text}
                              </Label>
                              {showResult && isCorrect && <CheckCircle2 className="w-6 h-6 text-green-600" />}
                              {showResult && isSelected && !isCorrect && <XCircle className="w-6 h-6 text-red-500" />}
                            </div>
                        );
                      })}
                    </RadioGroup>
                )}

                {q.question_type === 'text' && (
                    <div className="space-y-2 mt-4">
                      <Textarea
                          className="min-h-[120px] resize-y text-base p-4"
                          placeholder="Type your comprehensive answer here..."
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          disabled={submitted}
                      />
                      {submitted && <p className="text-sm text-muted-foreground flex items-center gap-1"><Loader2 className="w-3 h-3" /> Self-assessment required for text answers.</p>}
                    </div>
                )}
              </div>
            </Card>
        ))}

        <div className="flex items-center justify-end pt-6 border-t mt-8">
              <Button size="lg" onClick={handleSubmit} className="w-full sm:w-auto px-10 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all" disabled={Object.keys(answers).length < questions.length || isSubmitting}>
                {isSubmitting ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting...</> : "Submit Final Answers"}
              </Button>
        </div>
      </div>
  );
}