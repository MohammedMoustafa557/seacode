"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, XCircle, Award, Lock, UploadCloud, Code, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import confetti from "canvas-confetti";
import { useAuth } from "@/contexts/auth-context";

interface QuizOption { id: string; text: string; }
interface Question {
    id: string;
    lesson_id: string;
    question_text: string;
    question_type: 'multiple_choice' | 'text' | 'code' | 'file_upload';
    options: QuizOption[];
    correct_answer: string;
}

// ✅ 1. تحديث الـ Props لاستقبال دالة onPassed
export function FinalExam({ courseId, onPassed }: { courseId: string, onPassed?: () => void }) {
    const { user } = useAuth();
    const { toast } = useToast();

    // ... (باقي الـ State كما هو) ...
    const [questions, setQuestions] = useState<Question[]>([]);
    const [examLessonId, setExamLessonId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState<Record<string, any>>({});
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [examStatus, setExamStatus] = useState<{
        taken: boolean; passed: boolean; score: number; allowRetake: boolean; status?: string;
    } | null>(null);
    const [noExamFound, setNoExamFound] = useState(false);

    useEffect(() => {
        const initExam = async () => {
            if (!user) return;
            try {
                const { data: examLesson } = await supabase
                    .from("lessons")
                    .select("id, modules!inner(course_id)")
                    .eq("type", "final_exam")
                    .eq("modules.course_id", courseId)
                    .maybeSingle();

                if (!examLesson) {
                    setNoExamFound(true);
                    setLoading(false);
                    return;
                }

                setExamLessonId(examLesson.id);

                // التحقق من المحاولات السابقة
                const { data: submission } = await supabase
                    .from("exam_submissions")
                    .select("*")
                    .eq("user_id", user.id)
                    .eq("lesson_id", examLesson.id)
                    .maybeSingle();

                if (submission) {
                    if (submission.passed) {
                        // ✅ 2. لو الطالب كان ناجح قبل كده، نبلغ الـ Layout فوراً
                        onPassed?.();
                    }

                    if (submission.passed && !submission.allow_retake) {
                        setExamStatus({
                            taken: true,
                            passed: true,
                            score: submission.score,
                            allowRetake: false,
                            status: submission.status
                        });
                        setLoading(false);
                        return;
                    }
                }

                // جلب الأسئلة
                const { data: qData } = await supabase
                    .from("quiz_questions")
                    .select("*")
                    .eq("lesson_id", examLesson.id)
                    .order("sort_order");

                setQuestions(qData || []);

            } catch (error) {
                console.error("Exam Error", error);
            } finally {
                setLoading(false);
            }
        };

        initExam();
    }, [courseId, user]); // (ملاحظة: removed onPassed from dependency to avoid loop)

    // ... (دوال handleAnswerChange, handleFileUpload, calculateScore كما هي) ...
    const handleAnswerChange = (value: any) => {
        const qId = questions[currentQuestionIndex].id;
        setAnswers(prev => ({ ...prev, [qId]: value }));
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || !e.target.files[0] || !user) return;
        const file = e.target.files[0];
        const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `${user.id}/exam_uploads/${Date.now()}_${cleanFileName}`;

        const { error } = await supabase.storage.from("exam-files").upload(filePath, file);
        if (error) {
            toast({ variant: "destructive", title: "Upload Failed", description: error.message });
        } else {
            const { data } = supabase.storage.from("exam-files").getPublicUrl(filePath);
            handleAnswerChange(data.publicUrl);
            toast({ title: "File Uploaded", description: "Attached successfully." });
        }
    };

    const calculateScore = () => {
        let correctCount = 0;
        let totalAuto = 0;
        questions.forEach((q) => {
            if (q.question_type === 'multiple_choice') {
                totalAuto++;
                if (answers[q.id] === q.correct_answer) correctCount++;
            }
        });
        if (totalAuto === 0) return 0;
        return Math.round((correctCount / totalAuto) * 100);
    };

    const handleSubmit = async () => {
        if (!user || !examLessonId) return;
        setIsSubmitting(true);
        const autoScore = calculateScore();

        try {
            const { error } = await supabase.from("exam_submissions").upsert({
                user_id: user.id,
                course_id: courseId,
                lesson_id: examLessonId,
                score: autoScore,
                passed: false, // مبدئياً false لحد ما يتصحح
                answers: answers,
                status: 'pending_review',
                allow_retake: false
            }, { onConflict: 'user_id, lesson_id' });

            if (error) throw error;

            setExamStatus({
                taken: true,
                passed: false,
                score: autoScore,
                allowRetake: false,
                status: 'pending_review'
            });

            confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 }, colors: ['#6b7280'] });

            // ⚠️ ملاحظة: هنا لم نستدعِ onPassed لأن الحالة pending.
            // سيتم استدعاؤها فقط عندما يدخل الطالب مرة أخرى ويجد حالته Graded & Passed.

        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>;

    if (noExamFound) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground border-2 border-dashed rounded-xl bg-muted/20">
                <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
                <h3 className="text-lg font-semibold">No Final Exam Yet</h3>
                <p className="text-sm">The instructor hasn't added a final exam for this course.</p>
            </div>
        );
    }

    // @ts-ignore
    if (examStatus?.status === 'pending_review') {
        return (
            <Card className="max-w-2xl mx-auto mt-10 text-center border-blue-200 bg-blue-50/50">
                <CardContent className="p-10">
                    <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin-slow" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Submission Received</h2>
                    <p className="text-muted-foreground mb-4">Waiting for instructor grading.</p>
                </CardContent>
            </Card>
        );
    }

    if (examStatus?.passed && !examStatus.allowRetake) {
        return (
            <Card className="border-green-500/50 bg-green-50/20 max-w-2xl mx-auto mt-10">
                <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                    <div className="rounded-full bg-green-100 p-6 mb-6"><Award className="h-16 w-16 text-green-600" /></div>
                    <h2 className="text-2xl font-bold mb-2">Congratulations!</h2>
                    <p className="text-muted-foreground mb-6">You passed with <span className="font-bold">{examStatus.score}%</span></p>
                    <Button className="mt-6 bg-green-600 hover:bg-green-700" asChild><a href={`/certificates/${courseId}`}>Download Certificate</a></Button>
                </CardContent>
            </Card>
        );
    }

    if (examStatus?.status === 'graded' && !examStatus.passed) {
        return (
            <Card className="border-red-500/50 bg-red-50/20 max-w-2xl mx-auto mt-10">
                <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                    <div className="rounded-full bg-red-100 p-6 mb-6"><XCircle className="h-16 w-16 text-red-600" /></div>
                    <h2 className="text-2xl font-bold mb-2">Exam Result</h2>
                    <p className="text-muted-foreground mb-6">Unfortunately, you didn't pass. Score: {examStatus.score}%</p>
                </CardContent>
            </Card>
        );
    }

    if (questions.length === 0) return <div className="text-center p-10">No questions added.</div>;

    const currentQ = questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    return (
        <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
            <div className="flex justify-between items-end">
                <span className="text-sm text-muted-foreground">Question {currentQuestionIndex + 1} of {questions.length}</span>
                <Badge variant="outline">{(currentQ.question_type || 'multiple_choice').replace('_', ' ').toUpperCase()}</Badge>
            </div>
            <Progress value={progress} className="h-2" />

            <Card className="shadow-md">
                <CardHeader><CardTitle className="text-xl leading-relaxed">{currentQ.question_text}</CardTitle></CardHeader>
                <CardContent className="min-h-[200px]">
                    {currentQ.question_type === 'multiple_choice' && (
                        <RadioGroup value={answers[currentQ.id] || ""} onValueChange={handleAnswerChange} className="space-y-3">
                            {currentQ.options.map((option, idx) => (
                                <div key={idx} className={`flex items-center space-x-3 border rounded-xl p-4 cursor-pointer hover:bg-secondary/50 ${answers[currentQ.id] === option.id ? 'border-primary bg-primary/5' : ''}`}>
                                    <RadioGroupItem value={option.id} id={`opt-${idx}`} />
                                    <Label htmlFor={`opt-${idx}`} className="flex-1 cursor-pointer text-base">{option.text}</Label>
                                </div>
                            ))}
                        </RadioGroup>
                    )}
                    {currentQ.question_type === 'text' && (
                        <Textarea placeholder="Type answer..." className="min-h-[150px] text-lg" value={answers[currentQ.id] || ""} onChange={(e) => handleAnswerChange(e.target.value)} />
                    )}
                    {currentQ.question_type === 'code' && (
                        <div className="space-y-2">
                            <div className="bg-zinc-950 text-zinc-100 p-2 rounded-t-md flex items-center gap-2 text-xs font-mono"><Code className="w-4 h-4" /> Code Editor</div>
                            <Textarea placeholder="// Write code..." className="min-h-[200px] font-mono bg-zinc-900 text-zinc-50 border-zinc-800" value={answers[currentQ.id] || ""} onChange={(e) => handleAnswerChange(e.target.value)} />
                        </div>
                    )}
                    {currentQ.question_type === 'file_upload' && (
                        <div className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 bg-muted/10 hover:bg-muted/20 transition-colors">
                            <Input type="file" className="hidden" id="file-upload" onChange={handleFileUpload} />
                            <Label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                                <UploadCloud className="h-10 w-10 text-muted-foreground mb-3" />
                                <span className="text-lg font-medium">Click to Upload Project</span>
                            </Label>
                            {answers[currentQ.id] && <div className="mt-4 flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-sm font-medium"><CheckCircle className="w-4 h-4" /> Attached</div>}
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex justify-between bg-muted/5 pt-6">
                    <Button variant="ghost" disabled={currentQuestionIndex === 0} onClick={() => setCurrentQuestionIndex(p => p - 1)}>Previous</Button>
                    {currentQuestionIndex < questions.length - 1 ? (
                        <Button onClick={() => setCurrentQuestionIndex(p => p + 1)}>Next</Button>
                    ) : (
                        <Button onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin mr-2" /> : "Submit Exam"}</Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
}