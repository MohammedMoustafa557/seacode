"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, FileText, ExternalLink, BookOpen, AlertCircle, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";

// --- المكون الرئيسي: صفحة التصحيح المجمعة ---
export function GlobalGradingView() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAllSubmissions = async () => {
            if (!user) return;
            try {
                // جلب الامتحانات المعلقة الخاصة بكورسات المدرب
                const { data, error } = await supabase
                    .from("exam_submissions")
                    .select(`
                        *,
                        courses!inner ( id, title, instructor_id ),
                        profiles:user_id ( full_name ) 
                    `)
                    .eq("courses.instructor_id", user.id)
                    .eq("status", "pending_review")
                    .order("created_at", { ascending: false });

                if (error) throw error;
                setSubmissions(data || []);

            } catch (error: any) {
                console.error("Error fetching submissions:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAllSubmissions();
    }, [user]);

    // دالة حذف الامتحان من القائمة بعد التصحيح
    const removeSubmission = (id: string) => {
        setSubmissions(prev => prev.filter(s => s.id !== id));
    };

    if (loading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;

    if (submissions.length === 0) {
        return (
            <div className="text-center p-12 border-2 border-dashed rounded-xl bg-muted/30 mt-8">
                <CheckCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-xl font-semibold">All Caught Up!</h3>
                <p className="text-muted-foreground mt-2">No pending exams to grade.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold">Pending Reviews</h2>
                <Badge className="text-base px-3 py-1 bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-none">
                    {submissions.length} Waiting
                </Badge>
            </div>

            <div className="grid gap-6">
                {submissions.map((sub) => (
                    // نستخدم المكون الفرعي لكل امتحان عشان يجيب أسئلته براحته
                    <SubmissionItem key={sub.id} submission={sub} onGraded={() => removeSubmission(sub.id)} />
                ))}
            </div>
        </div>
    );
}

// --- المكون الفرعي: عنصر الامتحان (بيجيب الأسئلة ويعرضها) ---
function SubmissionItem({ submission, onGraded }: { submission: any, onGraded: () => void }) {
    const { toast } = useToast();
    const [questions, setQuestions] = useState<any[]>([]);
    const [loadingQuestions, setLoadingQuestions] = useState(false);
    const [expanded, setExpanded] = useState(false);

    // جلب الأسئلة فقط عند فتح الأكورديون (عشان منعملش Load عالي)
    const handleExpand = async (isOpen: boolean) => {
        setExpanded(isOpen);
        if (isOpen && questions.length === 0) {
            setLoadingQuestions(true);
            try {
                // بنجيب الأسئلة بناء على lesson_id المسجل في ورقة الامتحان
                const { data, error } = await supabase
                    .from("quiz_questions")
                    .select("*")
                    .eq("lesson_id", submission.lesson_id)
                    .order("sort_order");

                if (!error && data) {
                    setQuestions(data);
                }
            } catch (error) {
                console.error("Error fetching questions", error);
            } finally {
                setLoadingQuestions(false);
            }
        }
    };

    const handleConfirmGrade = async () => {
        const inputEl = document.getElementById(`grade-${submission.id}`) as HTMLInputElement;
        const score = Number(inputEl.value);

        if (score < 0 || score > 100) {
            toast({ title: "Invalid Score", description: "Score must be between 0 and 100", variant: "destructive" });
            return;
        }

        try {
            const passed = score >= 50;
            const { error } = await supabase
                .from("exam_submissions")
                .update({
                    score,
                    passed,
                    status: 'graded',
                    allow_retake: !passed // لو سقط، نفتح له الإعادة تلقائي
                })
                .eq("id", submission.id);

            if (error) throw error;

            toast({ title: "Graded Successfully", description: `Student ${passed ? 'Passed' : 'Failed'}` });
            onGraded(); // حذف من القائمة

        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        }
    };

    return (
        <Card className="overflow-hidden border-l-4 border-l-yellow-500 shadow-sm transition-all hover:shadow-md">
            <CardHeader className="bg-muted/10 pb-3 pt-4">
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="gap-1 bg-background">
                                <BookOpen className="w-3 h-3" /> {submission.courses.title}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                                {new Date(submission.created_at).toLocaleDateString()}
                            </span>
                        </div>
                        <CardTitle className="text-lg">{submission.profiles?.full_name || "Unknown Student"}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant="secondary">Auto-Score: {submission.score}%</Badge>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <Accordion type="single" collapsible className="w-full" onValueChange={(val) => handleExpand(val === "details")}>
                    <AccordionItem value="details" className="border-0">
                        <AccordionTrigger className="px-6 py-3 hover:bg-muted/5 font-medium">
                            Review & Grade
                        </AccordionTrigger>
                        <AccordionContent className="px-6 pb-6 pt-2">

                            {loadingQuestions ? (
                                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
                            ) : (
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        {questions.map((q, idx) => {
                                            const studentAnswer = submission.answers[q.id];
                                            const isMultipleChoice = q.question_type === 'multiple_choice';

                                            // تحديد الإجابة المختارة (لو اختياري)
                                            let displayAnswer = studentAnswer;
                                            let isCorrect = false;

                                            if (isMultipleChoice) {
                                                const selectedOption = q.options?.find((o: any) => o.id === studentAnswer);
                                                displayAnswer = selectedOption ? selectedOption.text : "No Selection";
                                                isCorrect = studentAnswer === q.correct_answer;
                                            }

                                            return (
                                                <div key={q.id} className="border rounded-lg p-4 bg-background">
                                                    {/* السؤال */}
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-semibold text-sm">
                                                            <span className="text-muted-foreground mr-2">Q{idx + 1}:</span>
                                                            {q.question_text}
                                                        </h4>
                                                        <Badge variant="outline" className="text-[10px] uppercase">
                                                            {q.question_type?.replace('_', ' ') || 'General'}
                                                        </Badge>
                                                    </div>

                                                    {/* منطقة الإجابة */}
                                                    <div className="bg-muted/20 p-3 rounded text-sm mt-2">
                                                        <span className="font-semibold text-muted-foreground block mb-1 text-xs uppercase tracking-wide">Student Answer:</span>

                                                        {q.question_type === 'code' ? (
                                                            <pre className="bg-zinc-900 text-zinc-50 p-3 rounded overflow-x-auto font-mono text-xs">
                                                                {studentAnswer || "// No code submitted"}
                                                            </pre>
                                                        ) : q.question_type === 'file_upload' ? (
                                                            studentAnswer ? (
                                                                <a href={studentAnswer} target="_blank" className="flex items-center gap-2 text-blue-600 hover:underline bg-blue-50 p-2 rounded border border-blue-100 w-fit">
                                                                    <FileText className="w-4 h-4" /> View Attached File <ExternalLink className="w-3 h-3" />
                                                                </a>
                                                            ) : <span className="text-muted-foreground italic">No file attached</span>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <span className={isMultipleChoice ? (isCorrect ? "text-green-700 font-medium" : "text-red-600 font-medium") : ""}>
                                                                    {String(displayAnswer)}
                                                                </span>
                                                                {isMultipleChoice && (
                                                                    isCorrect
                                                                        ? <Check className="w-4 h-4 text-green-600" />
                                                                        : <X className="w-4 h-4 text-red-600" />
                                                                )}
                                                            </div>
                                                        )}

                                                        {/* عرض الإجابة الصحيحة للمدرب (في حالة الاختياري والخطأ) */}
                                                        {isMultipleChoice && !isCorrect && (
                                                            <div className="mt-2 text-xs text-green-700 bg-green-50 p-2 rounded inline-block">
                                                                Correct Answer: <span className="font-bold">{q.options?.find((o: any) => o.id === q.correct_answer)?.text}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <Separator />

                                    {/* منطقة الدرجة النهائية */}
                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-yellow-50 p-6 rounded-lg border border-yellow-200 shadow-sm">
                                        <div className="space-y-1">
                                            <h3 className="font-bold text-lg text-yellow-900">Final Grading</h3>
                                            <p className="text-sm text-yellow-700">System calculated: {submission.score}%</p>
                                        </div>

                                        <div className="flex items-center gap-3 w-full sm:w-auto">
                                            <div className="grid gap-1">
                                                <label htmlFor={`grade-${submission.id}`} className="text-xs font-semibold uppercase text-yellow-800">Final Score (%)</label>
                                                <Input
                                                    type="number"
                                                    id={`grade-${submission.id}`}
                                                    defaultValue={submission.score}
                                                    className="w-24 bg-white text-center font-bold text-lg h-10 border-yellow-300 focus-visible:ring-yellow-400"
                                                    max={100} min={0}
                                                />
                                            </div>
                                            <Button size="lg" className="h-10 mt-5 bg-yellow-600 hover:bg-yellow-700 text-white" onClick={handleConfirmGrade}>
                                                Confirm Grade
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </CardContent>
        </Card>
    );
}