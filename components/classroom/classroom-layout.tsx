"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Waves,
  Loader2,
  PlayCircle,
  Lock,
  AlertCircle,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

// Import Sub-components
import { VideoPlayer } from "./video-player";
import { LiveChat } from "./live-chat";
import { CodeWorkspace } from "./code-workspace";
import { TasksQuiz } from "./tasks-quiz";
import { AIGrader } from "./ai-grader";
import { AssignmentSubmission } from "./assignment-submission";

interface QuizOption {
  id: string;
  text: string;
}

interface Lesson {
  id: string;
  title: string;
  type: "video" | "article" | "quiz" | "assignment";
  duration: number;
  is_free: boolean;
  content_url?: string;
  pdf_url?: string;
  has_quiz?: boolean;
  has_assignment?: boolean;
  quiz_question?: string;
  quiz_options?: QuizOption[];
  quiz_correct_answer?: string;
  assignment_description?: string;
}

interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
}

interface CourseData {
  id: string;
  title: string;
  price: number;
  instructor_id: string;
  modules: Module[];
}

// This data is now shared between CodeWorkspace and AIGrader, so it's lifted up.
const supportedLanguages = [
  {
    name: "HTML",
    language: "html", // Special case: rendered client-side
    version: "5",
    example: `<!DOCTYPE html>
<html>
<head>
  <title>Test Page</title>
  <style>
    body { font-family: sans-serif; padding: 1rem; }
    h1 { color: dodgerblue; }
  </style>
</head>
<body>
  <h1>Hello from HTML & CSS!</h1>
  <script>
    // You can write client-side JS here
    console.log('JavaScript is running in the iframe!');
  </script>
</body>
</html>`,
  },
  {
    name: "React (JSX)",
    language: "react-jsx-client", // Special case: rendered client-side
    version: "18.2.0",
    example: `// Write your React component here.
// The result will be rendered live in the console below.

function App() {
  const [count, setCount] = React.useState(0);

  return (
    <div style={{ padding: '1rem', fontFamily: 'sans-serif' }}>
      <h1 style={{ color: 'dodgerblue', fontSize: '1.5rem', fontWeight: 'bold' }}>Hello from React!</h1>
      <p style={{ marginTop: '0.5rem' }}>You clicked {count} times</p>
      <button 
        style={{ 
          marginTop: '0.5rem', 
          padding: '0.25rem 0.75rem', 
          fontSize: '0.875rem',
          color: 'white',
          backgroundColor: '#3b82f6', 
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
        onClick={() => setCount(count + 1)}
      >
        Click me
      </button>
    </div>
  );
}

// This is required to render your component
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
`,
  },
  {
    name: "Node.js",
    language: "javascript",
    version: "18.15.0",
    example: `console.log("Hello from Node.js!");`,
  },
  {
    name: "Python",
    language: "python",
    version: "3.10.0",
    example: `print("Hello from Python!")`,
  },
  {
    name: "TypeScript",
    language: "typescript",
    version: "5.0.3",
    example: `console.log("Hello from TypeScript!");`,
  },
  {
    name: "C++",
    language: "cpp",
    version: "10.2.0",
    example: `#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!";\n    return 0;\n}`,
  },
  {
    name: "Java",
    language: "java",
    version: "15.0.2",
    example: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}`,
  },
];
const initialLanguage = supportedLanguages[0];

export function ClassroomLayout({
  courseId,
  lessonId,
}: {
  courseId: string;
  lessonId?: string;
}) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [course, setCourse] = useState<CourseData | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeModule, setActiveModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [activeTab, setActiveTab] = useState("lessons");
  // State for progress tracking
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(
    new Set()
  );
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // State for the CodeWorkspace is now lifted up to the layout
  const [workspaceCode, setWorkspaceCode] = useState(initialLanguage.example);
  const [selectedWorkspaceLanguage, setSelectedWorkspaceLanguage] =
    useState(initialLanguage);

  const handleWorkspaceLanguageChange = (langName: string) => {
    const newLang = supportedLanguages.find((l) => l.name === langName);
    if (newLang) {
      setSelectedWorkspaceLanguage(newLang);
      setWorkspaceCode(newLang.example);
    }
  };

  // 1. التحقق من الاشتراك وجلب المحتوى
  useEffect(() => {
    // Effect for initial data fetching
    async function initClassroom() {
      if (!user) return;

      try {
        setLoading(true);

        // أ. التحقق من الاشتراك
        const { data: enrollment } = await supabase
          .from("enrollments")
          .select("id, status")
          .eq("user_id", user.id)
          .eq("course_id", courseId)
          .in("status", ["active", "completed"]) // مسموح فقط للنشط والمكتمل
          .single();

        if (!enrollment) {
          setIsEnrolled(false);
          setLoading(false);
          return;
        }
        setIsEnrolled(true);

        // ب. جلب محتوى الكورس
        const { data: courseData, error } = await supabase
          .from("courses")
          .select(
            `
            id, title, price, instructor_id,
            modules (
              id, title, "order",
              lessons (
                id, title, type, duration, is_free, content_url, pdf_url, 
                has_quiz, has_assignment, "order",
                quiz_question, quiz_options, quiz_correct_answer, assignment_description
              )
            )
          `
          )
          .eq("id", courseId)
          .order("order", { foreignTable: "modules", ascending: true })
          .order("order", { foreignTable: "modules.lessons", ascending: true })
          .single();

        if (error) throw error;

        // ج. جلب الدروس المكتملة
        const { data: completions } = await supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id);

        if (completions) {
          setCompletedLessons(
            new Set(completions.map((c: any) => c.lesson_id))
          );
        }

        // The data is now pre-sorted by the database query
        setCourse(courseData);
      } catch (error) {
        console.error("Error loading classroom:", error);
      } finally {
        setLoading(false);
      }
    }
    if (!authLoading) {
      initClassroom();
    }
  }, [courseId, user, authLoading]); // Removed lessonId dependency

  // Effect for syncing the active lesson from URL or setting a default
  useEffect(() => {
    if (!course) return; // Don't run until course data is loaded

    let newActiveLesson: Lesson | null = null;
    let newActiveModule: Module | null = null;

    if (lessonId) {
      for (const mod of course.modules) {
        const foundLesson = mod.lessons.find((l) => l.id === lessonId);
        if (foundLesson) {
          newActiveLesson = foundLesson;
          newActiveModule = mod;
          break;
        }
      }
    }

    // Fallback to the very first lesson if no valid lessonId is provided
    if (
      !newActiveLesson &&
      course.modules.length > 0 &&
      course.modules[0].lessons.length > 0
    ) {
      newActiveModule = course.modules[0];
      newActiveLesson = newActiveModule.lessons[0];
    }

    setActiveLesson(newActiveLesson);
    setActiveModule(newActiveModule);
  }, [course, lessonId]); // This now runs only when course data or lessonId changes

  // دالة تسجيل إكمال الدرس
  const handleMarkLessonComplete = useCallback(
    async (lessonIdToComplete: string) => {
      if (!user) return;

      // تحديث قاعدة البيانات
      const { error } = await supabase.from("lesson_progress").insert({
        user_id: user.id,
        lesson_id: lessonIdToComplete,
      });

      // Handle unique constraint violation (23505) gracefully.
      // This can happen if the request is sent twice.
      // Any other error is a real problem.
      if (error && error.code !== "23505") {
        console.error("Failed to mark lesson as complete", error);
        toast({
          title: "Sync Error",
          description: "Could not save your progress. Please try again.",
          variant: "destructive",
        });
        return; // Stop if there was a real error
      }

      // It either succeeded or was already complete in the DB.
      // Update local state to reflect completion.
      setCompletedLessons((prev) => {
        if (prev.has(lessonIdToComplete)) {
          return prev; // Avoid re-render if already completed
        }
        const newSet = new Set(prev);
        newSet.add(lessonIdToComplete);
        return newSet;
      });
    },
    [user, toast] // Removed completedLessons from dependencies to avoid stale closures
  );

  // دالة تحديث حالة الكورس عند اكتماله
  const handleCourseCompletion = useCallback(async () => {
    if (!user || !course) return;

    // Update enrollment status to 'completed'
    const { error } = await supabase
      .from("enrollments")
      .update({ status: "completed" })
      .eq("user_id", user.id)
      .eq("course_id", course.id);

    if (error) {
      console.error("Failed to mark course as complete", error);
      toast({
        title: "Sync Error",
        description: "Could not finalize course completion.",
        variant: "destructive",
      });
    }
  }, [user, course, toast]);

  // 2. منطق الانتقال التلقائي للدرس التالي
  const goToNextLesson = useCallback(async () => {
    // Prevent multiple rapid calls
    if (isTransitioning || !course || !activeLesson) {
      return;
    }

    setIsTransitioning(true);

    // ✅ تسجيل الدرس الحالي كمكتمل قبل الانتقال
    await handleMarkLessonComplete(activeLesson.id);

    // A more robust way to find the next lesson
    const allLessons = course.modules.flatMap((m) =>
      m.lessons.map((l) => ({ ...l, moduleId: m.id }))
    );
    const currentIndex = allLessons.findIndex((l) => l.id === activeLesson.id);

    if (currentIndex !== -1 && currentIndex < allLessons.length - 1) {
      const nextLesson = allLessons[currentIndex + 1];
      const nextModule = course.modules.find(
        (m) => m.id === nextLesson.moduleId
      );

      if (!nextModule) return; // Should not happen with this logic

      setActiveLesson(nextLesson);
      setActiveModule(nextModule);
      router.push(`/classroom/${courseId}?lesson=${nextLesson.id}`, {
        scroll: false,
      });

      // Smart navigation: if the new lesson has a task, switch to the tasks tab
      if (nextLesson.has_assignment || nextLesson.has_quiz) {
        setActiveTab("tasks");
        toast({
          title: "Activity Required",
          description: "This lesson has tasks to complete.",
        });
      } else {
        setActiveTab("lessons");
        toast({
          title: "Next Lesson",
          description: `Starting: ${nextLesson.title}`,
        });
      }
    } else {
      // This is the last lesson
      handleCourseCompletion(); // Mark the course as completed in the DB
      toast({
        title: "Course Complete! 🎉",
        description: "You have finished all lessons.",
        variant: "default",
      });
    }

    setIsTransitioning(false);
  }, [
    course,
    activeLesson,
    router,
    courseId,
    toast,
    handleMarkLessonComplete,
    handleCourseCompletion,
    isTransitioning,
  ]);

  // دالة تغيير الدرس يدوياً
  const handleLessonChange = (lesson: Lesson, module: Module) => {
    setActiveLesson(lesson);
    setActiveModule(module);
    router.push(`/classroom/${courseId}?lesson=${lesson.id}`, {
      scroll: false,
    });
    // إعادة تعيين التاب الافتراضي عند تغيير الدرس
    if (lesson.has_assignment || lesson.has_quiz) {
      setActiveTab("tasks");
    } else {
      setActiveTab("lessons");
    }
  };

  // حساب نسبة التقدم
  useEffect(() => {
    if (!course || course.modules.length === 0) {
      setProgressPercentage(0);
      return;
    }
    const totalLessons = course.modules.reduce(
      (acc, mod) => acc + mod.lessons.length,
      0
    );
    if (totalLessons === 0) {
      setProgressPercentage(0);
      return;
    }
    const percentage = Math.round((completedLessons.size / totalLessons) * 100);
    setProgressPercentage(percentage);
  }, [completedLessons, course]);

  // --- شاشات التحميل والحالة ---
  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isEnrolled || !course) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center border-destructive/20">
          <CardContent className="pt-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-destructive" />
            </div>
            <h2 className="text-2xl font-bold">Access Denied</h2>
            <p className="text-muted-foreground">
              Please enroll in this course to access the content.
            </p>
            <Button onClick={() => router.push("/courses")}>
              Browse Courses
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col lg:flex-row bg-background overflow-hidden">
      {/* 1. المنطقة الرئيسية (يسار الشاشة) */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b border-border px-4 bg-background shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Waves className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="overflow-hidden">
                <h1 className="text-sm font-semibold text-foreground truncate max-w-[200px] sm:max-w-md">
                  {course.title}
                </h1>
                <p className="text-xs text-muted-foreground truncate">
                  {activeModule?.title} • {activeLesson?.title}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 hidden sm:flex">
            <span className="text-xs text-muted-foreground">
              Course Progress
            </span>
            <div className="h-2 w-24 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            {/* --- زر الانتقال اليدوي --- */}
            <Button
              variant="secondary"
              size="sm"
              className="h-7 ml-4"
              onClick={goToNextLesson}
              title="Go to the next lesson"
            >
              Next
              <ArrowRight className="h-3 w-3 ml-1.5" />
            </Button>
          </div>
        </header>

        {/* Content Area (Resizable) */}
        <ResizablePanelGroup direction="horizontal" className="flex-1 h-full">
          {/* Left Panel: Video & Chat */}
          <ResizablePanel defaultSize={60} minSize={30}>
            <div className="flex h-full flex-col relative bg-black/5">
              <div className="w-full aspect-video bg-black sticky top-0 z-10 shadow-md">
                <VideoPlayer
                  url={activeLesson?.content_url || undefined}
                  title={activeLesson?.title}
                  // 🛑 هذا هو مفتاح الانتقال التلقائي
                  onVideoEnd={goToNextLesson}
                />
              </div>

              <div className="flex-1 overflow-hidden flex flex-col">
                <LiveChat
                  courseId={courseId}
                  isInstructor={
                    !!(user && course && user.id === course.instructor_id)
                  }
                />
              </div>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right Panel: Tabs (Curriculum, Tasks, etc) */}
          <ResizablePanel defaultSize={40} minSize={30}>
            <div className="flex h-full flex-col bg-background border-l">
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="flex h-full flex-col"
              >
                <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-2 overflow-x-auto h-12">
                  <TabsTrigger
                    value="lessons"
                    className="data-[state=active]:bg-secondary data-[state=active]:shadow-none"
                  >
                    Curriculum
                  </TabsTrigger>
                  <TabsTrigger
                    value="tasks"
                    className="data-[state=active]:bg-secondary data-[state=active]:shadow-none"
                  >
                    Tasks/Quiz
                    {(activeLesson?.has_quiz ||
                      activeLesson?.has_assignment) && (
                      <span className="ml-1.5 flex h-2 w-2 rounded-full bg-primary" />
                    )}
                  </TabsTrigger>
                  <TabsTrigger
                    value="workspace"
                    className="data-[state=active]:bg-secondary data-[state=active]:shadow-none"
                  >
                    Workspace
                  </TabsTrigger>
                  <TabsTrigger
                    value="ai-grader"
                    className="data-[state=active]:bg-secondary data-[state=active]:shadow-none"
                  >
                    AI Tutor
                  </TabsTrigger>
                </TabsList>

                {/* Tab: Curriculum */}
                <TabsContent
                  value="lessons"
                  className="flex-1 m-0 overflow-hidden"
                >
                  <ScrollArea className="h-full">
                    <div className="p-4 space-y-6">
                      {course.modules.map((module, mIndex) => (
                        <div key={module.id} className="space-y-2">
                          <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider px-2">
                            Module {mIndex + 1}: {module.title}
                          </h3>
                          <div className="space-y-1">
                            {module.lessons.map((lesson) => (
                              <button
                                key={lesson.id}
                                onClick={() =>
                                  handleLessonChange(lesson, module)
                                }
                                className={`w-full flex items-center gap-3 p-3 text-sm rounded-lg transition-all text-left
                                                    ${
                                                      activeLesson?.id ===
                                                      lesson.id
                                                        ? "bg-primary/10 text-primary font-medium border border-primary/20"
                                                        : "hover:bg-muted text-foreground border border-transparent"
                                                    }`}
                              >
                                {activeLesson?.id === lesson.id ? (
                                  <PlayCircle className="h-4 w-4 shrink-0 animate-pulse" />
                                ) : (
                                  <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="truncate">{lesson.title}</p>
                                  <div className="flex gap-2 mt-0.5">
                                    <span className="text-[10px] text-muted-foreground">
                                      {lesson.duration}m
                                    </span>
                                    {lesson.has_quiz && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] h-3 px-1"
                                      >
                                        Quiz
                                      </Badge>
                                    )}
                                    {lesson.has_assignment && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] h-3 px-1"
                                      >
                                        Task
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* Tab: Tasks & Quiz */}
                <TabsContent
                  value="tasks"
                  className="flex-1 m-0 overflow-hidden bg-muted/5"
                >
                  <ScrollArea className="h-full p-4">
                    <div className="space-y-6">
                      {/* عرض الـ Quiz إذا وجد */}
                      {activeLesson?.has_quiz ? (
                        <Card>
                          <CardContent className="pt-6">
                            <h3 className="font-semibold mb-4 flex items-center gap-2">
                              <CheckCircle2 className="w-5 h-5 text-primary" />{" "}
                              Lesson Quiz
                            </h3>
                            {/* تمرير `lessonId` للمكون ليقوم بجلب بياناته بنفسه */}
                            {activeLesson && (
                              <TasksQuiz lessonId={activeLesson.id} />
                            )}
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="text-center p-4 text-muted-foreground text-sm border rounded-lg border-dashed">
                          No quiz for this lesson.
                        </div>
                      )}

                      {/* عرض الـ Assignment إذا وجد */}
                      {activeLesson?.has_assignment ? (
                        <div>
                          <h3 className="font-semibold mb-4 flex items-center gap-2 px-1">
                            <FileText className="w-5 h-5 text-primary" />{" "}
                            Assignment
                          </h3>
                          <div className="mb-4 p-4 bg-card border rounded-lg text-sm text-muted-foreground">
                            {activeLesson.assignment_description ||
                              "No instructions provided."}
                          </div>
                          <AssignmentSubmission
                            courseId={courseId}
                            lessonId={activeLesson.id}
                            lessonTitle={activeLesson.title}
                            assignmentDescription={
                              activeLesson.assignment_description
                            }
                          />
                        </div>
                      ) : (
                        <div className="text-center p-4 text-muted-foreground text-sm border rounded-lg border-dashed">
                          No assignment for this lesson.
                        </div>
                      )}

                      {/* عرض ملف الـ PDF إذا وجد */}
                      {activeLesson?.pdf_url && (
                        <div className="mt-6">
                          <Button variant="outline" className="w-full" asChild>
                            <a
                              href={activeLesson.pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FileText className="mr-2 h-4 w-4" /> Download
                              Lesson PDF
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="workspace" className="flex-1 m-0">
                  <CodeWorkspace
                    code={workspaceCode}
                    setCode={setWorkspaceCode}
                    selectedLanguage={selectedWorkspaceLanguage}
                    onLanguageChange={handleWorkspaceLanguageChange}
                    supportedLanguages={supportedLanguages}
                  />
                </TabsContent>
                <TabsContent
                  value="ai-grader"
                  className="flex-1 m-0 overflow-auto"
                >
                  {/* Pass the current code from the workspace to the AI Grader */}
                  <AIGrader codeToAnalyze={workspaceCode} />
                </TabsContent>
              </Tabs>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
