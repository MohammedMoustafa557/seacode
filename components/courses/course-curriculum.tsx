"use client"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Circle, PlayCircle, FileQuestion, Code2, FolderKanban } from "lucide-react"
import Link from "next/link"

interface Lesson {
  title: string
  duration: string
  completed: boolean
  type: "video" | "quiz" | "practice" | "project"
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
  const getModuleProgress = (lessons: Lesson[]) => {
    const completed = lessons.filter((l) => l.completed).length
    return Math.round((completed / lessons.length) * 100)
  }

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-6">
      <h2 className="text-lg font-semibold text-foreground">Course Curriculum</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {modules.length} modules, {modules.reduce((acc, m) => acc + m.lessons.length, 0)} lessons
      </p>

      <Accordion type="multiple" defaultValue={["module-2"]} className="mt-4">
        {modules.map((module, moduleIndex) => {
          const progress = getModuleProgress(module.lessons)
          return (
            <AccordionItem key={moduleIndex} value={`module-${moduleIndex}`} className="border-border/50">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex flex-1 items-center justify-between pr-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                        progress === 100
                          ? "bg-chart-3/20 text-chart-3"
                          : progress > 0
                            ? "bg-primary/20 text-primary"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {moduleIndex + 1}
                    </div>
                    <span className="font-medium text-foreground">{module.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{module.lessons.length} lessons</span>
                    {progress === 100 && (
                      <Badge variant="outline" className="bg-chart-3/10 text-chart-3 border-chart-3/30">
                        Complete
                      </Badge>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="ml-11 space-y-1 pt-2">
                  {module.lessons.map((lesson, lessonIndex) => {
                    const Icon = lessonIcons[lesson.type]
                    return (
                      <Link
                        key={lessonIndex}
                        href={`/classroom/javascript-essentials?lesson=${moduleIndex}-${lessonIndex}`}
                        className="flex items-center justify-between rounded-lg p-2.5 transition-colors hover:bg-secondary"
                      >
                        <div className="flex items-center gap-3">
                          {lesson.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-chart-3" />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" />
                          )}
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          <span className={`text-sm ${lesson.completed ? "text-muted-foreground" : "text-foreground"}`}>
                            {lesson.title}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                      </Link>
                    )
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </div>
  )
}
