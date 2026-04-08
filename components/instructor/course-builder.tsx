"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Loader2, Plus, Edit, Video, FileText, CheckCircle2, Save, UploadCloud, Link as LinkIcon, AlertCircle, X, Trash2, GripVertical, ListChecks, Trophy, Sparkles } from "lucide-react";
import { generateQuizQuestionsWithAI } from "@/app/actions/quiz-ai-actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

// --- Interfaces ---
interface QuizOption {
    id: string;
    text: string;
}

interface QuizQuestion {
    id?: string;
    question_text: string;
    question_type?: 'multiple_choice' | 'text' | 'code' | 'file_upload';
    options: QuizOption[];
    correct_answer: string;
}

interface Lesson {
    id?: string;
    title: string;
    type: 'video' | 'article' | 'quiz' | 'assignment' | 'final_exam'
    content_url?: string | null
    pdf_url?: string | null
    has_quiz?: boolean
    has_assignment?: boolean
    quiz_question?: string | null
    quiz_options?: QuizOption[] | null
    quiz_correct_answer?: string | null
    questions?: QuizQuestion[]
    assignment_description?: string | null
    sort_order: number
    duration?: number
}

interface Module {
    id?: string
    title: string
    lessons: Lesson[]
    sort_order: number
}

interface CourseDetails {
    id: string
    title: string
    description: string
    modules: Module[]
    price?: number
    discount_price?: number
    level?: string
    category?: string
}

export function CourseBuilder({ courseId }: { courseId: string }) {
    const { toast } = useToast()
    const [course, setCourse] = useState<CourseDetails | null>(null)
    const [loading, setLoading] = useState(true)
    const [moduleTitle, setModuleTitle] = useState("")
    const [isSavingCourseInfo, setIsSavingCourseInfo] = useState(false)
    const [courseInfoForm, setCourseInfoForm] = useState({ title: "", description: "", price: "", discount_price: "", level: "", category: "" })

    const [editingLesson, setEditingLesson] = useState<{ lesson: Lesson | null, moduleId: string } | null>(null)

    // جلب بيانات الكورس
    const fetchCourseData = async () => {
        try {
            console.log("Fetching course data for:", courseId);
            const { data, error } = await supabase
                .from('courses')
                .select(`
                    id, title, description, price, discount_price, level, category,
                    modules (
                        id, title, sort_order,
                        lessons (
                            id, title, type, content_url, pdf_url, 
                            has_quiz, has_assignment, sort_order, 
                            quiz_question, assignment_description, duration, 
                            quiz_options, quiz_correct_answer
                        )
                    )
                `)
                .eq('id', courseId)
                .single()

            if (error) throw error
            if (data) {
                const modules = data.modules as Module[];
                modules.sort((a, b) => a.sort_order - b.sort_order);

                for (const mod of modules) {
                    mod.lessons.sort((a, b) => a.sort_order - b.sort_order);
                    for (const lesson of mod.lessons) {
                        // جلب الأسئلة إذا كان الدرس اختبار
                        if (lesson.type === 'quiz' || lesson.type === 'final_exam') {
                            const { data: qData, error: qError } = await supabase
                                .from('quiz_questions')
                                .select('*')
                                .eq('lesson_id', lesson.id)
                                .order('sort_order');

                            if (qError) console.error("Error fetching questions:", qError);
                            lesson.questions = qData || [];
                        }
                    }
                }

                setCourse({ ...data, modules: modules })
                setCourseInfoForm({
                    title: data.title,
                    description: data.description,
                    price: data.price ? data.price.toString() : "",
                    discount_price: data.discount_price ? data.discount_price.toString() : "",
                    level: data.level || "beginner",
                    category: data.category || "Development",
                })
            }
        } catch (error: any) {
            console.error("Fetch Error:", error);
            toast({ variant: "destructive", title: "Error", description: `Failed to load course: ${error.message}` })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchCourseData() }, [courseId])

    const handleDeleteLesson = async (lessonId: string) => {
        if (!confirm("Are you sure you want to delete this lesson?")) return;
        try {
            const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
            if (error) throw error;
            if (course) {
                const updatedModules = course.modules.map(mod => ({
                    ...mod,
                    lessons: mod.lessons.filter(l => l.id !== lessonId)
                }));
                setCourse({ ...course, modules: updatedModules });
            }
            toast({ title: "Deleted", description: "Lesson removed successfully." });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        }
    };

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination || !course) return;
        const { source, destination, type } = result;

        if (type === 'MODULE') {
            const newModules = Array.from(course.modules);
            const [removed] = newModules.splice(source.index, 1);
            newModules.splice(destination.index, 0, removed);

            const updatedModules = newModules.map((m, index) => ({ ...m, sort_order: index + 1 }));
            setCourse({ ...course, modules: updatedModules });

            for (const mod of updatedModules) {
                if (mod.id) await supabase.from('modules').update({ sort_order: mod.sort_order }).eq('id', mod.id);
            }
        }

        if (type === 'LESSON') {
            const sourceModuleIndex = course.modules.findIndex(m => m.id === source.droppableId);
            const destModuleIndex = course.modules.findIndex(m => m.id === destination.droppableId);

            const newModules = [...course.modules];
            const sourceLessons = [...newModules[sourceModuleIndex].lessons];
            const [movedLesson] = sourceLessons.splice(source.index, 1);

            if (sourceModuleIndex === destModuleIndex) {
                sourceLessons.splice(destination.index, 0, movedLesson);
                newModules[sourceModuleIndex].lessons = sourceLessons.map((l, i) => ({ ...l, sort_order: i + 1 }));
            } else {
                const destLessons = [...newModules[destModuleIndex].lessons];
                destLessons.splice(destination.index, 0, movedLesson);
                newModules[sourceModuleIndex].lessons = sourceLessons.map((l, i) => ({ ...l, sort_order: i + 1 }));
                newModules[destModuleIndex].lessons = destLessons.map((l, i) => ({ ...l, sort_order: i + 1 }));

                if (movedLesson.id) await supabase.from('lessons').update({ module_id: destination.droppableId }).eq('id', movedLesson.id);
            }

            setCourse({ ...course, modules: newModules });

            const updates = [
                ...newModules[sourceModuleIndex].lessons.map(l => ({ id: l.id, sort_order: l.sort_order })),
                ...(sourceModuleIndex !== destModuleIndex ? newModules[destModuleIndex].lessons.map(l => ({ id: l.id, sort_order: l.sort_order })) : [])
            ];

            for (const u of updates) {
                if (u.id) await supabase.from('lessons').update({ sort_order: u.sort_order }).eq('id', u.id);
            }
        }
    };

    const handleAddModule = async () => {
        if (!moduleTitle) return
        try {
            const newOrder = (course?.modules.length || 0) + 1
            const { data, error } = await supabase
                .from('modules')
                .insert([{ course_id: courseId, title: moduleTitle, sort_order: newOrder }])
                .select('id, title, sort_order')
                .single()

            if (error) throw error
            setCourse(prev => ({ ...prev!, modules: [...prev!.modules, { ...data, lessons: [] }] }))
            setModuleTitle("")
            toast({ title: "Module Added", description: "Start adding lessons." })
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message })
        }
    }

    // 🔥🔥🔥🔥🔥 التعديل الأهم هنا 🔥🔥🔥🔥🔥
    const handleSaveLesson = async (lessonData: Lesson, moduleId: string) => {
        if (!course) return
        try {
            console.log("Saving Lesson Payload:", lessonData); // Debug Log

            let savedLessonId = lessonData.id;
            const lessonPayload = {
                title: lessonData.title,
                content_url: lessonData.content_url || null, // Ensure null if empty
                pdf_url: lessonData.pdf_url || null,
                has_quiz: lessonData.type === 'quiz',
                has_assignment: lessonData.type === 'assignment',
                assignment_description: lessonData.assignment_description || null,
                type: lessonData.type,
                sort_order: lessonData.sort_order,
                duration: lessonData.duration || 0,
                module_id: moduleId
            }

            // 1. Save Lesson Basic Info
            if (savedLessonId) {
                console.log("Updating existing lesson:", savedLessonId);
                const { error } = await supabase.from('lessons').update(lessonPayload).eq('id', savedLessonId)
                if (error) {
                    console.error("Update Error:", error);
                    throw error;
                }
            } else {
                console.log("Inserting new lesson...");
                const { data, error } = await supabase.from('lessons').insert([lessonPayload]).select().single()
                if (error) {
                    console.error("Insert Error:", error);
                    throw error;
                }
                savedLessonId = data.id
                console.log("New Lesson ID:", savedLessonId);
            }

            // 2. Handle Quiz Questions
            if ((lessonData.type === 'quiz' || lessonData.type === 'final_exam') && lessonData.questions) {
                console.log("Handling Quiz Questions for lesson:", savedLessonId);

                // First delete old questions
                const { error: deleteError } = await supabase.from('quiz_questions').delete().eq('lesson_id', savedLessonId);
                if (deleteError) {
                    console.error("Delete Questions Error:", deleteError);
                    throw deleteError;
                }

                if (lessonData.questions.length > 0) {
                    const questionsPayload = lessonData.questions.map((q, idx) => ({
                        lesson_id: savedLessonId,
                        question_text: q.question_text,
                        question_type: q.question_type || 'multiple_choice',
                        options: q.options, // تأكد ان الداتا بيز نوع العمود jsonb
                        correct_answer: q.correct_answer,
                        sort_order: idx + 1
                    }));

                    console.log("Inserting Questions:", questionsPayload);
                    const { error: insertQError } = await supabase.from('quiz_questions').insert(questionsPayload);
                    if (insertQError) {
                        console.error("Insert Questions Error:", insertQError);
                        throw insertQError;
                    }
                }
            }

            await fetchCourseData() // Refresh Data
            toast({ title: "Lesson Saved", description: "Successfully updated content." })
            setEditingLesson(null)
        } catch (error: any) {
            console.error("FULL SAVE ERROR:", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Failed to save lesson details." })
        }
    }

    const handleSaveCourseInfo = async () => {
        setIsSavingCourseInfo(true)
        try {
            const { error } = await supabase.from('courses').update({
                title: courseInfoForm.title,
                description: courseInfoForm.description,
                price: parseFloat(courseInfoForm.price),
                discount_price: courseInfoForm.discount_price ? parseFloat(courseInfoForm.discount_price) : null,
                level: courseInfoForm.level,
                category: courseInfoForm.category
            }).eq('id', courseId)

            if (error) throw error
            toast({ title: "Saved", description: "Course info updated." })
            await fetchCourseData()
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message })
        } finally {
            setIsSavingCourseInfo(false)
        }
    }

    if (loading) return <Card className="h-96 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></Card>
    if (!course) return <div className="text-center py-12">Course details not found.</div>

    return (
        <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Course Curriculum</CardTitle>
                    <CardDescription>Drag and drop to reorder.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-2">
                        <Input placeholder="New Module Title" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} />
                        <Button onClick={handleAddModule} disabled={!moduleTitle}><Plus className="w-4 h-4 mr-2" /> Add Module</Button>
                    </div>

                    <DragDropContext onDragEnd={onDragEnd}>
                        <Droppable droppableId="all-modules" type="MODULE">
                            {(provided) => (
                                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
                                    {course.modules.map((module, mIndex) => (
                                        <Draggable key={module.id} draggableId={module.id!} index={mIndex}>
                                            {(provided) => (
                                                <div ref={provided.innerRef} {...provided.draggableProps} className="border rounded-lg overflow-hidden bg-card">
                                                    <div className="bg-muted/30 p-3 flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div {...provided.dragHandleProps} className="cursor-grab hover:text-primary">
                                                                <GripVertical className="w-5 h-5 text-muted-foreground" />
                                                            </div>
                                                            <span className="font-semibold text-lg">{module.title}</span>
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <Button variant="outline" size="sm" onClick={() => setEditingLesson({
                                                                lesson: { title: "", type: "video", sort_order: module.lessons.length + 1 },
                                                                moduleId: module.id!
                                                            })}>
                                                                <Plus className="w-4 h-4 mr-1" /> Lesson
                                                            </Button>
                                                            <Button variant="destructive" size="sm" onClick={() => setEditingLesson({
                                                                lesson: { title: "Final Exam", type: "final_exam", sort_order: module.lessons.length + 1, questions: [] },
                                                                moduleId: module.id!
                                                            })}>
                                                                <Trophy className="w-4 h-4 mr-1" /> Exam
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <Droppable droppableId={module.id!} type="LESSON">
                                                        {(provided) => (
                                                            <div {...provided.droppableProps} ref={provided.innerRef} className="p-2 space-y-2">
                                                                {module.lessons.map((lesson, lIndex) => (
                                                                    <Draggable key={lesson.id} draggableId={lesson.id!} index={lIndex}>
                                                                        {(provided) => (
                                                                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="flex items-center justify-between p-3 bg-white dark:bg-zinc-900 border rounded-md hover:bg-accent/50 transition-colors">
                                                                                <div className="flex items-center gap-3">
                                                                                    <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                                                                                    {lesson.type === 'video' && <Video className="w-4 h-4 text-blue-500" />}
                                                                                    {lesson.type === 'article' && <FileText className="w-4 h-4 text-green-500" />}
                                                                                    {lesson.type === 'quiz' && <ListChecks className="w-4 h-4 text-orange-500" />}
                                                                                    {lesson.type === 'assignment' && <Badge variant="default" className="h-4">Task</Badge>}
                                                                                    {lesson.type === 'final_exam' && <Trophy className="w-4 h-4 text-red-600" />}
                                                                                    <span className="font-medium">{lesson.title}</span>
                                                                                    {lesson.type === 'final_exam' && <Badge variant="destructive" className="text-[10px] ml-2">Final Exam</Badge>}
                                                                                </div>

                                                                                <div className="flex gap-2">
                                                                                    <Button variant="ghost" size="sm" onClick={() => setEditingLesson({ lesson, moduleId: module.id! })}>
                                                                                        <Edit className="w-4 h-4" />
                                                                                    </Button>
                                                                                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20" onClick={() => handleDeleteLesson(lesson.id!)}>
                                                                                        <Trash2 className="w-4 h-4" />
                                                                                    </Button>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </Draggable>
                                                                ))}
                                                                {provided.placeholder}
                                                                {module.lessons.length === 0 && <div className="text-center p-4 text-muted-foreground text-sm border-dashed border-2 rounded">No lessons yet. Drop here.</div>}
                                                            </div>
                                                        )}
                                                    </Droppable>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </DragDropContext>
                </CardContent>
            </Card>

            <div className="space-y-6">
                <Card>
                    <CardHeader><CardTitle>Course Info</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Title</Label>
                            <Input value={courseInfoForm.title} onChange={(e) => setCourseInfoForm({...courseInfoForm, title: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea value={courseInfoForm.description} onChange={(e) => setCourseInfoForm({...courseInfoForm, description: e.target.value})} className="min-h-[100px]" />
                        </div>
                        <Button className="w-full" onClick={handleSaveCourseInfo} disabled={isSavingCourseInfo}>
                            {isSavingCourseInfo ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} Save Info
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Pricing & Settings</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Price ($)</Label>
                            <Input type="number" value={courseInfoForm.price} onChange={(e) => setCourseInfoForm({...courseInfoForm, price: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <Label>Level</Label>
                            <Select value={courseInfoForm.level} onValueChange={(val) => setCourseInfoForm({...courseInfoForm, level: val})}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="beginner">Beginner</SelectItem>
                                    <SelectItem value="intermediate">Intermediate</SelectItem>
                                    <SelectItem value="advanced">Advanced</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button className="w-full" variant="outline" onClick={handleSaveCourseInfo} disabled={isSavingCourseInfo}>Update Settings</Button>
                    </CardContent>
                </Card>
            </div>

            <LessonDialog
                editingLesson={editingLesson}
                onClose={() => setEditingLesson(null)}
                onSave={handleSaveLesson}
            />
        </div>
    )
}

// ... (LessonDialog code remains the same, assuming it works correctly)
interface LessonDialogProps {
    editingLesson: { lesson: Lesson | null, moduleId: string } | null;
    onClose: () => void;
    onSave: (lesson: Lesson, moduleId: string) => Promise<void>;
}

const LessonDialog = ({ editingLesson, onClose, onSave }: LessonDialogProps) => {
    const { toast } = useToast()
    const [lessonData, setLessonData] = useState<Lesson | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)

    const [videoFile, setVideoFile] = useState<File | null>(null)
    const [pdfFile, setPdfFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [isGeneratingAI, setIsGeneratingAI] = useState(false)
    const [aiCustomInstructions, setAiCustomInstructions] = useState("")
    const { user } = useAuth()

    useEffect(() => {
        if (editingLesson) {
            setLessonData({
                ...editingLesson.lesson!,
                has_quiz: editingLesson.lesson?.has_quiz ?? false,
                has_assignment: editingLesson.lesson?.has_assignment ?? false,
                duration: editingLesson.lesson?.duration ?? 0,
                questions: editingLesson.lesson?.questions || [],
                assignment_description: editingLesson.lesson?.assignment_description ?? '',
            })
            setVideoFile(null)
            setPdfFile(null)
            setActiveQuestionIndex(0)
        }
    }, [editingLesson])

    const uploadFileToBunny = async (file: File) => {
        setUploading(true)
        setUploadProgress(0)
        try {
            const initResponse = await fetch('/api/bunny/create-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: lessonData?.title || file.name })
            })
            if (!initResponse.ok) throw new Error("Failed to get Bunny permission.")
            const { videoId, libraryId, uploadUrl, uploadKey } = await initResponse.json()
            return new Promise<string>((resolve, reject) => {
                const xhr = new XMLHttpRequest()
                xhr.open("PUT", uploadUrl, true)
                xhr.setRequestHeader("AccessKey", uploadKey)
                xhr.setRequestHeader("Content-Type", "application/octet-stream")
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100))
                }
                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 201) resolve(`https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`)
                    else reject(new Error(`Bunny Upload Error: ${xhr.status}`))
                }
                xhr.onerror = () => reject(new Error("Network Error."))
                xhr.send(videoFile!)
            })
        } catch (error: any) {
            setUploadProgress(0)
            throw error
        } finally {
            setUploading(false)
        }
    }

    const uploadFileToSupabase = async (file: File) => {
        if (!file || !user) return null
        const storagePath = `${user.id}/pdfs/${Date.now()}_${file.name}`
        const { error: uploadError } = await supabase.storage.from('lesson-content').upload(storagePath, file, { upsert: true })
        if (uploadError) throw uploadError
        const { data: { publicUrl } } = supabase.storage.from('lesson-content').getPublicUrl(storagePath)
        return publicUrl
    }

    const addQuestion = () => {
        const newQ: QuizQuestion = {
            question_text: "New Question",
            options: [{ id: '1', text: '' }, { id: '2', text: '' }],
            correct_answer: '1'
        };
        setLessonData({ ...lessonData!, questions: [...(lessonData!.questions || []), newQ] });
        setActiveQuestionIndex((lessonData!.questions?.length || 0));
    };

    const updateQuestion = (index: number, field: keyof QuizQuestion, value: any) => {
        const updatedQs = [...(lessonData!.questions || [])];
        updatedQs[index] = { ...updatedQs[index], [field]: value };
        setLessonData({ ...lessonData!, questions: updatedQs });
    };

    const updateOption = (qIndex: number, optIndex: number, text: string) => {
        const updatedQs = [...(lessonData!.questions || [])];
        updatedQs[qIndex].options[optIndex].text = text;
        setLessonData({ ...lessonData!, questions: updatedQs });
    };

    const addOption = (qIndex: number) => {
        const updatedQs = [...(lessonData!.questions || [])];
        updatedQs[qIndex].options.push({ id: Date.now().toString(), text: '' });
        setLessonData({ ...lessonData!, questions: updatedQs });
    };

    const removeQuestion = (index: number) => {
        const updatedQs = [...(lessonData!.questions || [])];
        updatedQs.splice(index, 1);
        setLessonData({ ...lessonData!, questions: updatedQs });
        setActiveQuestionIndex(Math.max(0, index - 1));
    };

    const handleGenerateAI = async () => {
        if (!lessonData?.title) {
            toast({ title: "Error", description: "Lesson title required to generate context.", variant: 'destructive' });
            return;
        }

        setIsGeneratingAI(true);
        try {
            const context = lessonData.content_url || lessonData.assignment_description || "";
            const generatedQs = await generateQuizQuestionsWithAI(lessonData.title, context, aiCustomInstructions);

            if (Array.isArray(generatedQs) && generatedQs.length > 0) {
                setLessonData({ ...lessonData, questions: [...(lessonData.questions || []), ...generatedQs] });
                toast({ title: "AI Generation Complete", description: `Added ${generatedQs.length} questions.` });
            }
        } catch (error: any) {
            toast({ title: "Generation Failed", description: error.message, variant: 'destructive' });
        } finally {
            setIsGeneratingAI(false);
        }
    };

    const handleSave = async () => {
        if (!lessonData?.title) { toast({ title: "Error", description: "Lesson title required.", variant: 'destructive' }); return; }
        const isQuiz = lessonData.type === 'quiz' || lessonData.type === 'final_exam';
        if (isQuiz && (!lessonData.questions || lessonData.questions.length === 0)) { toast({ title: "Quiz Error", description: "Add at least one question.", variant: 'destructive' }); return; }

        setIsSaving(true);
        try {
            let finalVideoUrl = lessonData.content_url
            let finalPdfUrl = lessonData.pdf_url
            if (videoFile) finalVideoUrl = await uploadFileToBunny(videoFile)
            if (pdfFile) finalPdfUrl = await uploadFileToSupabase(pdfFile)

            await onSave({
                ...lessonData,
                content_url: finalVideoUrl,
                pdf_url: finalPdfUrl,
                type: lessonData.type,
                sort_order: lessonData.sort_order,
                duration: lessonData.duration,
            }, editingLesson!.moduleId)
            // toast removed here because onSave handles it
        } catch (error: any) {
            toast({ title: "Save Failed", description: error.message, variant: 'destructive' });
        } finally {
            setIsSaving(false);
            onClose();
        }
    }

    if (!editingLesson || !lessonData) return null
    const isNew = !lessonData.id
    const isQuiz = lessonData.type === 'quiz' || lessonData.type === 'final_exam';

    return (
        <Dialog open={!!editingLesson} onOpenChange={onClose}>
            <DialogContent className="w-[95vw] lg:w-[800px] max-w-[95vw] lg:max-w-[1200px] h-[70vh] min-h-[400px] max-h-[90vh] flex flex-col overflow-auto resize border-2 border-primary/20">
                <DialogHeader>
                    <DialogTitle>{lessonData.type === 'final_exam' ? "Final Exam" : (isNew ? "Add New Lesson" : "Edit Lesson")}</DialogTitle>
                    <DialogDescription>Content Editor</DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto pr-4 p-2">
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Title *</Label>
                                <Input value={lessonData.title} onChange={e => setLessonData({...lessonData, title: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <Select value={lessonData.type} onValueChange={(val: any) => setLessonData({...lessonData, type: val})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="video">Video Lecture</SelectItem>
                                        <SelectItem value="article">Article/PDF</SelectItem>
                                        <SelectItem value="quiz">Quiz</SelectItem>
                                        <SelectItem value="assignment">Assignment</SelectItem>
                                        <SelectItem value="final_exam">Final Exam</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        {lessonData.type === 'video' && (
                            <>
                                <div className="space-y-2"><Label>Duration (Min)</Label><Input type="number" min="1" value={lessonData.duration || ''} onChange={e => setLessonData({...lessonData, duration: parseInt(e.target.value) || 0 })} /></div>
                                <Card className="p-3 bg-muted/30 border-dashed border-2">
                                    <Label className="mb-2 block">Video Content (Bunny.net)</Label>
                                    <div className="space-y-3">
                                        {isSaving ? <div className="space-y-1"><div className="flex justify-between text-xs"><span>Uploading...</span><span>{uploadProgress}%</span></div><Progress value={uploadProgress} className="h-2" /></div> : <Input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files ? e.target.files[0] : null)} disabled={isSaving} />}
                                        <p className="text-xs text-muted-foreground text-center">- OR -</p>
                                        <Input placeholder="Embed URL" value={lessonData.content_url || ""} onChange={e => setLessonData({...lessonData, content_url: e.target.value})} disabled={isSaving} />
                                    </div>
                                </Card>
                            </>
                        )}
                        {lessonData.type === 'article' && (
                            <div className="space-y-4">
                                <div className="space-y-2"><Label>Text Content (Optional)</Label><Textarea className="min-h-[200px]" placeholder="Write your long-form article content here..." value={lessonData.content_url || ''} onChange={(e) => setLessonData({...lessonData, content_url: e.target.value})} disabled={isSaving} /></div>
                                <div className="space-y-2"><Label>PDF Attachment (Optional)</Label><Input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files ? e.target.files[0] : null)} disabled={isSaving} />{(lessonData.pdf_url || pdfFile) && <Badge variant="secondary" className="mt-2">PDF Ready</Badge>}</div>
                            </div>
                        )}
                        {isQuiz && (
                            <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 bg-gray-50/50 dark:bg-gray-900/50 space-y-6 min-h-[400px] shadow-sm">
                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-6">
                                    <div className="flex-1 space-y-3 w-full">
                                        <h3 className="font-semibold flex items-center gap-2 text-lg text-gray-900 dark:text-white">
                                            {lessonData.type === 'final_exam' ? <Trophy className="w-5 h-5 text-yellow-500" /> : <ListChecks className="w-5 h-5 text-primary" />}
                                            Questions Manager ({lessonData.questions?.length || 0})
                                        </h3>
                                        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xl">
                                            <Input
                                                placeholder="Custom AI Instructions (e.g., Make it hard, Focus on React Hooks...)"
                                                value={aiCustomInstructions}
                                                onChange={(e) => setAiCustomInstructions(e.target.value)}
                                                className="flex-1 bg-white dark:bg-[#111] border-gray-200 dark:border-gray-700 shadow-sm"
                                            />
                                            <Button size="sm" variant="secondary" onClick={handleGenerateAI} disabled={isGeneratingAI} className="shrink-0 bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 shadow-sm dark:bg-[#1a1a1a] dark:text-white dark:border-gray-700 dark:hover:bg-[#222]">
                                                {isGeneratingAI ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2 text-primary" />}
                                                Generate with AI
                                            </Button>
                                        </div>
                                    </div>

                                    <Button size="sm" onClick={addQuestion} className="shrink-0 shadow-sm rounded-lg"><Plus className="w-4 h-4 mr-1" /> Add Question</Button>
                                </div>
                                <div className="flex flex-col md:flex-row gap-4 min-h-[450px] h-auto">
                                    <div className="w-full md:w-1/3 border-r-0 md:border-r border-b md:border-b-0 pb-4 md:pb-0 pr-0 md:pr-2 overflow-y-auto space-y-2">
                                        {lessonData.questions?.map((q, idx) => (
                                            <div key={idx} onClick={() => setActiveQuestionIndex(idx)} className={`p-3 rounded-md cursor-pointer text-sm flex justify-between items-center group transition-colors ${activeQuestionIndex === idx ? 'bg-primary text-primary-foreground shadow-sm' : 'hover:bg-accent bg-card border'}`}>
                                                <div className="flex items-center gap-2 overflow-hidden">{q.question_type === 'code' && <span className="text-[10px] font-mono bg-zinc-800 text-white px-1 rounded">{'</>'}</span>}{q.question_type === 'file_upload' && <UploadCloud className="w-3 h-3" />}<span className="truncate font-medium">Q{idx + 1}: {q.question_text || 'Empty'}</span></div>
                                                <Trash2 className="w-4 h-4 opacity-0 group-hover:opacity-100 hover:text-destructive shrink-0 transition-opacity" onClick={(e) => { e.stopPropagation(); removeQuestion(idx); }} />
                                            </div>
                                        ))}
                                    </div>
                                    <div className="w-full md:w-2/3 pl-0 md:pl-2 overflow-y-auto pb-4">
                                        {lessonData.questions && lessonData.questions[activeQuestionIndex] ? (
                                            <div className="space-y-6">
                                                <div className="space-y-1"><Label className="text-base">Question Type</Label><Select value={lessonData.questions[activeQuestionIndex].question_type || 'multiple_choice'} onValueChange={(val: any) => updateQuestion(activeQuestionIndex, 'question_type', val)}><SelectTrigger className="w-full md:w-1/2"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="multiple_choice">Multiple Choice</SelectItem><SelectItem value="text">Written Answer (Text)</SelectItem><SelectItem value="code">Code Challenge</SelectItem><SelectItem value="file_upload">File Upload (Project)</SelectItem></SelectContent></Select></div>
                                                <div className="space-y-1"><Label className="text-base">Question Text</Label><Textarea className="min-h-[100px] resize-y" value={lessonData.questions[activeQuestionIndex].question_text} onChange={(e) => updateQuestion(activeQuestionIndex, 'question_text', e.target.value)} placeholder="Enter question text here..." /></div>
                                                {(!lessonData.questions[activeQuestionIndex].question_type || lessonData.questions[activeQuestionIndex].question_type === 'multiple_choice') ? (
                                                    <div className="space-y-3"><Label className="text-base flex items-center justify-between">Options <span className="text-xs font-normal text-muted-foreground">(Click circle to mark correct)</span></Label>{lessonData.questions[activeQuestionIndex].options.map((opt, optIdx) => (<div key={optIdx} className="flex gap-3 items-center bg-muted/10 p-2 rounded-md"><div className={`w-6 h-6 rounded-full border-2 cursor-pointer flex items-center justify-center transition-colors ${lessonData.questions![activeQuestionIndex].correct_answer === opt.id ? 'bg-green-500 border-green-500' : 'border-muted-foreground/30 hover:border-green-500/50'}`} onClick={() => updateQuestion(activeQuestionIndex, 'correct_answer', opt.id)}>{lessonData.questions![activeQuestionIndex].correct_answer === opt.id && <CheckCircle2 className="w-4 h-4 text-white" />}</div><Input className="flex-1" value={opt.text} onChange={(e) => updateOption(activeQuestionIndex, optIdx, e.target.value)} placeholder={`Option ${optIdx + 1}`} /></div>))}<Button size="sm" variant="outline" onClick={() => addOption(activeQuestionIndex)} className="mt-2 w-full border-dashed"><Plus className="w-4 h-4 mr-2" /> Add Option</Button></div>
                                                ) : (<div className="p-4 bg-blue-50 dark:bg-blue-900/20 text-sm text-blue-700 dark:text-blue-300 rounded-md border border-blue-200"><p className="font-semibold mb-1">{lessonData.questions[activeQuestionIndex].question_type === 'code' && "Code Challenge Mode"}{lessonData.questions[activeQuestionIndex].question_type === 'text' && "Written Essay Mode"}{lessonData.questions[activeQuestionIndex].question_type === 'file_upload' && "File Upload Mode"}</p><p className="text-xs opacity-80">Manual grading required.</p></div>)}
                                            </div>
                                        ) : (<div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-4 py-12"><ListChecks className="w-12 h-12 opacity-20" /><p className="text-lg">Select or add a question.</p></div>)}
                                    </div>
                                </div>
                            </div>
                        )}
                        {lessonData.type === 'assignment' && (<div className="space-y-2"><Label>Assignment Description</Label><Textarea className="min-h-[150px] resize-y" value={lessonData.assignment_description || ''} onChange={e => setLessonData({...lessonData, assignment_description: e.target.value})} /></div>)}
                    </div>
                </div>
                <DialogFooter className="pt-2 border-t mt-auto"><Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button><Button onClick={handleSave} disabled={isSaving}>{isSaving ? "Saving..." : "Save Lesson"}</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    )
}