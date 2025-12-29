"use client"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Lock, PlayCircle, FileQuestion, Code2, FolderKanban } from "lucide-react"
import { cn } from "@/lib/utils" // تأكد أنك تستدعي هذه الدالة لدمج الكلاسات

// --- Interfaces ---
interface Lesson {
    id: string
    title: string
    duration: string
    isFree: boolean
    completed?: boolean
    isLocked?: boolean
    type?: "video" | "quiz" | "practice" | "project"
}

interface Module {
    title: string
    lessons: Lesson[]
}

interface CourseCurriculumProps {
    modules: Module[]
}

const lessonIcons = {
    video: PlayCircle,
    quiz: FileQuestion,
    practice: Code2,
    project: FolderKanban,
}

export function CourseCurriculum({ modules }: CourseCurriculumProps) {
    return (
        // استخدمنا Accordion بدل الـ divs العادية عشان القوائم تفتح وتقفل
        <Accordion
            type="multiple"
            className="w-full bg-card rounded-xl border border-border overflow-hidden"
            defaultValue={modules.map((_, i) => `item-${i}`)}
        >
            {modules.map((module, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="border-b border-border last:border-0">

                    {/* رأس الموديول */}
                    <AccordionTrigger className="px-6 py-4 hover:bg-muted/50 hover:no-underline transition-all">
                        <span className="font-semibold text-foreground text-left text-base">
                            {module.title}
                        </span>
                    </AccordionTrigger>

                    {/* قائمة الدروس */}
                    <AccordionContent className="p-0 bg-card">
                        <div className="flex flex-col divide-y divide-border">
                            {module.lessons.map((lesson) => {
                                // تحديد الأيقونة المناسبة
                                const Icon = lessonIcons[lesson.type || "video"] || PlayCircle

                                return (
                                    <div
                                        key={lesson.id}
                                        className={cn(
                                            "flex items-center justify-between px-6 py-4 transition-colors",
                                            // تغيير الخلفية عند الوقوف عليها فقط إذا لم يكن الدرس مقفولاً
                                            lesson.isLocked
                                                ? "opacity-60 cursor-not-allowed bg-muted/20"
                                                : "hover:bg-accent/50 cursor-pointer"
                                        )}
                                    >
                                        {/* الجزء الأيمن: الأيقونة والعنوان */}
                                        <div className="flex items-center gap-3.5">
                                            {lesson.completed ? (
                                                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                                            ) : lesson.isLocked ? (
                                                <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                                            ) : (
                                                <Icon className="w-5 h-5 text-primary shrink-0" />
                                            )}

                                            <span className={cn(
                                                "text-sm font-medium",
                                                lesson.completed ? "text-muted-foreground line-through decoration-border" : "text-foreground"
                                            )}>
                                                {lesson.title}
                                            </span>
                                        </div>

                                        {/* الجزء الأيسر: المدة والبادج */}
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0 pl-4">
                                            {lesson.isFree && (
                                                <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20">
                                                    Free
                                                </Badge>
                                            )}
                                            <span>{lesson.duration}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
    )
}