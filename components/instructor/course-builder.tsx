"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Loader2, Plus, Edit, Video, FileText, CheckCircle, Save, UploadCloud, Link as LinkIcon, AlertCircle, X, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog" 
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/contexts/auth-context" 
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"

// تعريف واجهات البيانات (Interfaces)
interface QuizOption {
    id: string;
    text: string;
}

interface Lesson {
    id?: string
    title: string
    type: 'video' | 'article' | 'quiz' | 'assignment'
    content_url?: string | null // رابط الفيديو (Bunny)
    pdf_url?: string | null     // رابط PDF (Supabase)
    has_quiz?: boolean
    has_assignment?: boolean
    quiz_question?: string | null
    quiz_options?: QuizOption[] | null
    quiz_correct_answer?: string | null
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
                // ترتيب الموديولات والدروس
                const sortedModules = (data.modules as Module[]).sort((a, b) => a.sort_order - b.sort_order)
                sortedModules.forEach(mod => mod.lessons.sort((a, b) => a.sort_order - b.sort_order))
                
                setCourse({ ...data, modules: sortedModules })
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
            toast({ variant: "destructive", title: "Error", description: `Failed to load course: ${error.message}` })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchCourseData() }, [courseId])


    // إضافة موديول جديد
    const handleAddModule = async () => {
        if (!moduleTitle) return
        
        try {
            const newOrder = (course?.modules.length || 0) + 1
            const { data, error } = await supabase
                .from('modules')
                .insert([{
                    course_id: courseId,
                    title: moduleTitle,
                    sort_order: newOrder
                }])
                .select('id, title, sort_order')
                .single()

            if (error) throw error
            
            setCourse(prev => ({
                ...prev!,
                modules: [...prev!.modules, { ...data, lessons: [] }]
            }))
            setModuleTitle("")
            toast({ title: "Module Added", description: "Start adding lessons." })

        } catch (error: any) {
            toast({ variant: "destructive", title: "Failed to Add Module", description: error.message })
        }
    }
    
    // حفظ الدرس (جديد أو تعديل)
    const handleSaveLesson = async (lessonData: Lesson, moduleId: string) => {
        if (!course) return
        const moduleIndex = course.modules.findIndex(m => m.id === moduleId)
        if (moduleIndex === -1) return

        try {
            const lessonPayload = {
                title: lessonData.title,
                content_url: lessonData.content_url,
                pdf_url: lessonData.pdf_url,
                has_quiz: lessonData.has_quiz,
                has_assignment: lessonData.has_assignment,
                quiz_question: lessonData.quiz_question, 
                quiz_options: lessonData.quiz_options, 
                quiz_correct_answer: lessonData.quiz_correct_answer, 
                assignment_description: lessonData.assignment_description, 
                type: lessonData.type,
                sort_order: lessonData.sort_order,
                duration: lessonData.duration
            }

            if (lessonData.id) {
                const { error } = await supabase.from('lessons').update(lessonPayload).eq('id', lessonData.id)
                if (error) throw error
            } else {
                const newOrder = course.modules[moduleIndex].lessons.length + 1
                const { error } = await supabase
                    .from('lessons')
                    .insert([{ 
                        ...lessonPayload, 
                        module_id: moduleId,
                        sort_order: newOrder,
                    }])
                if (error) throw error
            }

            await fetchCourseData() 
            toast({ title: "Lesson Saved", description: "Successfully updated content." })
            setEditingLesson(null)
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: `Failed to save lesson: ${error.message}` })
        }
    }

    // تحديث معلومات الكورس العامة
    const handleSaveCourseInfo = async () => {
        setIsSavingCourseInfo(true)
        try {
            const { error } = await supabase
                .from('courses')
                .update({
                    title: courseInfoForm.title,
                    description: courseInfoForm.description,
                    price: parseFloat(courseInfoForm.price),
                    discount_price: courseInfoForm.discount_price ? parseFloat(courseInfoForm.discount_price) : null,
                    level: courseInfoForm.level,
                    category: courseInfoForm.category
                })
                .eq('id', courseId)
            
            if (error) throw error

            toast({ title: "Course Info Updated", description: "Basic details saved." })
            await fetchCourseData() 

        } catch (error: any) {
             toast({ variant: "destructive", title: "Update Failed", description: error.message })
        } finally {
            setIsSavingCourseInfo(false)
        }
    }

    // حل مشكلة Hydration للـ Accordion
    const getAccordionDefaultValue = () => {
        const firstModuleId = course?.modules.length && course.modules[0].id ? course.modules[0].id : null;
        return firstModuleId ? [firstModuleId] : [];
    }


    if (loading) return (
        <Card className="h-96 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </Card>
    )

    if (!course) return <div className="text-center py-12">Course details not found.</div>

    return (
        <div className="grid lg:grid-cols-3 gap-6">
            
            {/* 1. قائمة المنهج (Curriculum) */}
            <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Course Curriculum</CardTitle>
                    <CardDescription>Organize your content into modules and lessons.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    
                    <div className="flex gap-2">
                        <Input 
                            placeholder="New Module Title"
                            value={moduleTitle}
                            onChange={(e) => setModuleTitle(e.target.value)}
                        />
                        <Button onClick={handleAddModule} disabled={!moduleTitle}>
                            <Plus className="w-4 h-4 mr-2" /> Add Module
                        </Button>
                    </div>

                    <Accordion 
                        type="multiple" 
                        defaultValue={getAccordionDefaultValue()} 
                        className="w-full"
                    >
                        {course.modules.map((module, mIndex) => (
                            <AccordionItem key={module.id} value={module.id!} className="border-border">
                                <AccordionTrigger className="font-semibold text-lg hover:no-underline px-2">
                                    <span className="text-primary mr-3">Module {mIndex + 1}:</span> {module.title}
                                </AccordionTrigger>
                                <AccordionContent className="p-2 space-y-3 bg-muted/20 border-t">
                                    {module.lessons.map((lesson, lIndex) => (
                                        <div key={lesson.id} className="flex items-center justify-between p-3 bg-card rounded-lg shadow-sm hover:bg-card/80 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="secondary" className="w-6 h-6 flex items-center justify-center rounded-full shrink-0">
                                                    {lIndex + 1}
                                                </Badge>
                                                <div className="flex items-center gap-2">
                                                    {lesson.type === 'video' && <Video className="w-4 h-4 text-blue-500" />}
                                                    {lesson.type === 'article' && <FileText className="w-4 h-4 text-green-500" />}
                                                    {lesson.has_quiz && <Badge variant="destructive" className="h-4">Quiz</Badge>}
                                                    {lesson.has_assignment && <Badge variant="default" className="h-4">Task</Badge>}
                                                    
                                                    <div>
                                                        <p className="text-sm font-medium">{lesson.title}</p>
                                                        <p className="text-xs text-muted-foreground">{lesson.type.toUpperCase()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button variant="ghost" size="icon" onClick={() => setEditingLesson({ lesson, moduleId: module.id! })}>
                                                    <Edit className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}

                                    <div className="flex justify-center pt-2">
                                        <Button variant="secondary" size="sm" onClick={() => setEditingLesson({ 
                                            lesson: { title: "", type: "video", sort_order: 0, has_quiz: false, has_assignment: false }, 
                                            moduleId: module.id! 
                                        })}>
                                            <Plus className="w-4 h-4 mr-2" /> Add New Lesson
                                        </Button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>

            {/* 2. معلومات الكورس الأساسية */}
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Course Info</CardTitle>
                    </CardHeader>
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
                    <CardHeader>
                        <CardTitle>Pricing & Settings</CardTitle>
                    </CardHeader>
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
            
            {/* 3. نافذة إضافة/تعديل الدرس */}
            <LessonDialog 
                editingLesson={editingLesson} 
                onClose={() => setEditingLesson(null)} 
                onSave={handleSaveLesson}
            />

        </div>
    )
}

// --- المكون الفرعي: نافذة تعديل الدرس ---
interface LessonDialogProps {
    editingLesson: { lesson: Lesson | null, moduleId: string } | null;
    onClose: () => void;
    onSave: (lesson: Lesson, moduleId: string) => Promise<void>;
}

const LessonDialog = ({ editingLesson, onClose, onSave }: LessonDialogProps) => {
    const { toast } = useToast() 
    const [lessonData, setLessonData] = useState<Lesson | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    
    const [videoFile, setVideoFile] = useState<File | null>(null)
    const [pdfFile, setPdfFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const { user } = useAuth() 

    useEffect(() => {
        if (editingLesson) {
            setLessonData({
                ...editingLesson.lesson!,
                has_quiz: editingLesson.lesson?.has_quiz ?? false,
                has_assignment: editingLesson.lesson?.has_assignment ?? false,
                duration: editingLesson.lesson?.duration ?? 0, 
                quiz_question: editingLesson.lesson?.quiz_question ?? '',
                assignment_description: editingLesson.lesson?.assignment_description ?? '',
                quiz_options: editingLesson.lesson?.quiz_options ?? [], 
                quiz_correct_answer: editingLesson.lesson?.quiz_correct_answer ?? '',
            })
            setVideoFile(null)
            setPdfFile(null)
        }
    }, [editingLesson])

    // رفع الفيديو لـ Bunny.net
    const uploadFileToBunny = async (file: File) => {
        setUploading(true)
        setUploadProgress(0)
        try {
            const initResponse = await fetch('/api/bunny/create-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: lessonData?.title || file.name })
            })

            if (!initResponse.ok) {
                const errorBody = await initResponse.json();
                throw new Error(errorBody.error || "Failed to get Bunny permission.")
            }
            
            const { videoId, libraryId, uploadUrl, uploadKey } = await initResponse.json()

            return new Promise<string>((resolve, reject) => {
                const xhr = new XMLHttpRequest()
                xhr.open("PUT", uploadUrl, true) 
                xhr.setRequestHeader("AccessKey", uploadKey) 
                xhr.setRequestHeader("Content-Type", "application/octet-stream")

                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        setUploadProgress(Math.round((event.loaded / event.total) * 100))
                    }
                }

                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 201) {
                        resolve(`https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`)
                    } else {
                        reject(new Error(`Bunny Upload Error: ${xhr.status}`))
                    }
                }

                xhr.onerror = () => reject(new Error("Network Error."))
                xhr.send(videoFile!)
            })
        } catch (error: any) {
            setUploadProgress(0)
            throw new Error(error.message)
        } finally {
            setUploading(false)
        }
    }

    // رفع PDF لـ Supabase Storage
    const uploadFileToSupabase = async (file: File) => {
        if (!file || !user) return null
        const storagePath = `${user.id}/pdfs/${Date.now()}_${file.name}`
        const { error: uploadError } = await supabase.storage.from('lesson-content').upload(storagePath, file, { upsert: true })
        if (uploadError) throw uploadError
        const { data: { publicUrl } } = supabase.storage.from('lesson-content').getPublicUrl(storagePath)
        return publicUrl
    }

    const updateQuizOption = (index: number, text: string) => {
        const newOptions = lessonData!.quiz_options ? [...lessonData!.quiz_options] : [];
        newOptions[index] = { ...newOptions[index], text };
        setLessonData({ ...lessonData!, quiz_options: newOptions });
    };

    const addQuizOption = () => {
        const newOptions = lessonData!.quiz_options ? [...lessonData!.quiz_options] : [];
        newOptions.push({ id: `opt-${Date.now()}`, text: "" });
        setLessonData({ ...lessonData!, quiz_options: newOptions });
    };

    const removeQuizOption = (id: string) => {
        const newOptions = lessonData!.quiz_options ? lessonData!.quiz_options.filter(opt => opt.id !== id) : [];
        setLessonData({ ...lessonData!, quiz_options: newOptions });
    };

    const handleSave = async () => {
        if (!lessonData?.title) {
             toast({ title: "Error", description: "Lesson title is required.", variant: 'destructive' });
             return;
        }
        if (!lessonData.content_url && !videoFile && lessonData.type === 'video') {
            toast({ title: "Error", description: "Video content required.", variant: 'destructive' });
            return;
        }

        if (lessonData.has_quiz && (!lessonData.quiz_question || lessonData.quiz_options?.length! < 2 || !lessonData.quiz_correct_answer)) {
             toast({ title: "Quiz Error", description: "Incomplete Quiz details.", variant: 'destructive' });
             return;
        }

        setIsSaving(true);

        try {
            let finalVideoUrl = lessonData.content_url
            let finalPdfUrl = lessonData.pdf_url

            if (videoFile) {
                finalVideoUrl = await uploadFileToBunny(videoFile)
            }

            if (pdfFile) {
                finalPdfUrl = await uploadFileToSupabase(pdfFile) 
            }

            await onSave({
                ...lessonData,
                content_url: finalVideoUrl,
                pdf_url: finalPdfUrl,
                type: lessonData.type,
                sort_order: lessonData.sort_order,
                duration: lessonData.duration, 
                quiz_question: lessonData.quiz_question, 
                assignment_description: lessonData.assignment_description, 
                quiz_options: lessonData.quiz_options, 
                quiz_correct_answer: lessonData.quiz_correct_answer, 
            }, editingLesson!.moduleId)

            toast({ title: "Lesson Saved", description: "Content updated successfully." });

        } catch (error: any) {
            toast({ title: "Save Failed", description: error.message, variant: 'destructive' });
        } finally {
            setIsSaving(false);
            onClose();
        }
    }

    if (!editingLesson || !lessonData) return null
    const isNew = !lessonData.id

    return (
        <Dialog open={!!editingLesson} onOpenChange={onClose}>
            <DialogContent className="max-w-xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>{isNew ? "Add New Lesson" : "Edit Lesson"}</DialogTitle>
                    <DialogDescription>Set content URLs and lesson activities.</DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="h-[75vh] pr-4">
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Lesson Title *</Label>
                            <Input value={lessonData.title} onChange={e => setLessonData({...lessonData, title: e.target.value})} />
                        </div>
                        
                        <div className="space-y-2">
                            <Label>Lesson Type</Label>
                            <Select value={lessonData.type} onValueChange={(val: any) => setLessonData({...lessonData, type: val})}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="video">Video Lecture</SelectItem>
                                    <SelectItem value="article">Article/Text</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {lessonData.type === 'video' && (
                            <>
                                <div className="space-y-2">
                                    <Label>Video Duration (Min) *</Label>
                                    <Input type="number" min="1" value={lessonData.duration || ''} onChange={e => setLessonData({...lessonData, duration: parseInt(e.target.value) || 0 })} />
                                </div>
                                <Card className="space-y-2 p-3 bg-muted/30">
                                    <Label>Video Content (Bunny.net)</Label>
                                    <div className="flex flex-col gap-2">
                                        {isSaving ? (
                                            <><div className="text-sm text-center">Uploading...</div><Progress value={uploadProgress} className="h-2" /></>
                                        ) : (
                                            <Input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files ? e.target.files[0] : null)} disabled={isSaving} />
                                        )}
                                        {lessonData.content_url && !videoFile && <Badge variant="default">Existing Video</Badge>}
                                        <p className="text-xs text-muted-foreground">Or paste Embed URL:</p>
                                        <Input value={lessonData.content_url || ""} onChange={e => setLessonData({...lessonData, content_url: e.target.value})} disabled={isSaving} />
                                    </div>
                                </Card>
                            </>
                        )}

                        <div className="space-y-2">
                            <Label>Supplementary PDF (Supabase)</Label>
                            <Input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files ? e.target.files[0] : null)} disabled={isSaving} />
                            {(lessonData.pdf_url || pdfFile) && <Badge variant="secondary">PDF Ready</Badge>}
                        </div>

                        <Card className="space-y-2 p-3 bg-primary/5 border-primary/20">
                             <Label>Activities</Label>
                             <div className="flex gap-4">
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="has_quiz" checked={lessonData.has_quiz} onCheckedChange={(c) => setLessonData({...lessonData, has_quiz: !!c})} />
                                    <label htmlFor="has_quiz">Quiz</label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="has_assignment" checked={lessonData.has_assignment} onCheckedChange={(c) => setLessonData({...lessonData, has_assignment: !!c})} />
                                    <label htmlFor="has_assignment">Assignment</label>
                                </div>
                             </div>

                             {lessonData.has_quiz && (
                                <div className="space-y-2 mt-2">
                                    <Label>Quiz Question</Label>
                                    <Textarea value={lessonData.quiz_question || ''} onChange={e => setLessonData({...lessonData, quiz_question: e.target.value})} />
                                    <Label>Options</Label>
                                    {lessonData.quiz_options?.map((opt, idx) => (
                                        <div key={opt.id} className="flex gap-2">
                                            <Input value={opt.text} onChange={e => updateQuizOption(idx, e.target.value)} />
                                            <Button size="sm" variant={lessonData.quiz_correct_answer === opt.id ? "default" : "outline"} onClick={() => setLessonData({...lessonData, quiz_correct_answer: opt.id})}>Correct</Button>
                                            <Button size="icon" variant="ghost" onClick={() => removeQuizOption(opt.id)}><X className="h-4 w-4" /></Button>
                                        </div>
                                    ))}
                                    <Button size="sm" variant="secondary" onClick={addQuizOption}>+ Option</Button>
                                </div>
                             )}

                             {lessonData.has_assignment && (
                                <div className="space-y-2 mt-2">
                                    <Label>Assignment Description</Label>
                                    <Textarea value={lessonData.assignment_description || ''} onChange={e => setLessonData({...lessonData, assignment_description: e.target.value})} />
                                </div>
                             )}
                        </Card>
                    </div>
                </ScrollArea>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Processing..." : "Save Lesson"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}