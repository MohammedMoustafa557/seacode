"use client";
import { FinalExam } from "./final-exam";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Waves,
  Loader2,
  PlayCircle,
  Lock,
  CheckCircle2,
  FileText,
  Trophy,
  ListChecks,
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

import ReactMarkdown from "react-markdown";

// Import Sub-components
import { VideoPlayer } from "./video-player";
import { LiveChat } from "./live-chat";
import { CodeWorkspace } from "./code-workspace";
import { TasksQuiz } from "./tasks-quiz";
import { AIGrader } from "./ai-grader";
import { ClassroomAI } from "./tools/classroom-ai";
import { AssignmentSubmission } from "./assignment-submission";
// ✅ استيراد مكون التوصية
import { CourseRecommendation } from "./course-recommendation";

interface QuizOption {
  id: string;
  text: string;
}

interface Lesson {
  id: string;
  title: string;
  type: "video" | "article" | "quiz" | "assignment" | "final_exam";
  duration: number;
  is_free: boolean;
  content_url?: string;
  pdf_url?: string;
  has_quiz?: boolean;
  // ✅ استقبال عدد الأسئلة
  quiz_questions?: { count: number }[];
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
  next_course_id?: string;
  next_course?: {
    id: string;
    title: string;
    description: string;
    price: number;
    image_url?: string;
    level?: string;
  };
  modules: Module[];
}

const supportedLanguages = [
  {
    name: "HTML",
    language: "html",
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
    console.log('JavaScript is running in the iframe!');
  </script>
</body>
</html>`,
  },
  {
    name: "React (JSX)",
    language: "react-jsx-client",
    version: "18.2.0",
    example: `function App() {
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
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(
      new Set()
  );
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState(supportedLanguages[0]);
  // ✅ States for Recommendation
  const [showRecommendation, setShowRecommendation] = useState(false);
  const [nextCourseData, setNextCourseData] = useState<any>(null);

  const [workspaceCode, setWorkspaceCode] = useState(initialLanguage.example);
  const [selectedWorkspaceLanguage, setSelectedWorkspaceLanguage] =
      useState(initialLanguage);

  const handleWorkspaceLanguageChange = (langName: string) => {
    const newLang = supportedLanguages.find((l) => l.name === langName);
    if (newLang) {
      setSelectedWorkspaceLanguage(newLang);
      setWorkspaceCode(newLang.example);
      setSelectedLanguage(newLang);
    }
  };

  useEffect(() => {
    async function initClassroom() {
      if (!user) return;

      try {
        setLoading(true);

        const { data: hasAccess, error: accessError } = await supabase.rpc(
            "check_course_access",
            {
              p_user_id: user.id,
              p_course_id: courseId,
            }
        );

        if (accessError) {
          console.error("Error checking access:", accessError);
        }

        if (!hasAccess) {
          setIsEnrolled(false);
          setLoading(false);
          return;
        }

        setIsEnrolled(true);

        // ✅ تم إزالة التعليق من داخل الاستعلام هنا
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
                quiz_questions(count),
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
        setCourse(courseData);

        // ✅ جلب الاقتراح التلقائي
        const { data: autoRec, error: recError } = await supabase.rpc(
            'get_auto_recommendation',
            {
              p_user_id: user.id,
              p_current_course_id: courseId
            }
        );

        if (!recError && autoRec && autoRec.length > 0) {
          console.log("Auto Recommendation Found:", autoRec[0]);
          setNextCourseData(autoRec[0]);
        }

        const { data: completions } = await supabase
            .from("lesson_progress")
            .select("lesson_id")
            .eq("user_id", user.id);

        if (completions) {
          setCompletedLessons(
              new Set(completions.map((c: any) => c.lesson_id))
          );
        }

      } catch (error) {
        console.error("Error loading classroom:", JSON.stringify(error, null, 2));
      } finally {
        setLoading(false);
      }
    }
    if (!authLoading) {
      initClassroom();
    }
  }, [courseId, user, authLoading]);

  useEffect(() => {
    if (!course) return;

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
  }, [course, lessonId]);

  const handleMarkLessonComplete = useCallback(
      async (lessonIdToComplete: string): Promise<boolean> => {
        if (!user) return false;

        if (completedLessons.has(lessonIdToComplete)) {
            return false;
        }

        const { data: existing } = await supabase
            .from("lesson_progress")
            .select("id")
            .eq("user_id", user.id)
            .eq("lesson_id", lessonIdToComplete)
            .maybeSingle();

        if (existing) {
          setCompletedLessons((prev) => {
              const newSet = new Set(prev);
              newSet.add(lessonIdToComplete);
              return newSet;
          });
          return false;
        }

        const { error } = await supabase.from("lesson_progress").insert({
          user_id: user.id,
          lesson_id: lessonIdToComplete,
        });

        if (error) {
          console.error("Failed to mark lesson as complete", error);
          return false;
        }

        setCompletedLessons((prev) => {
          const newSet = new Set(prev);
          newSet.add(lessonIdToComplete);
          return newSet;
        });

        return true;
      },
      [user, completedLessons]
  );

  // Auto-complete logic for Article lessons
  const articleObserver = useRef<IntersectionObserver | null>(null);
  const articleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      if (activeLesson?.type !== "article") return;

      const element = articleEndRef.current;
      if (!element) return;

      let timeoutId: NodeJS.Timeout;

      const observer = new IntersectionObserver(
          (entries) => {
              if (entries[0].isIntersecting) {
                  // Wait 2 seconds to ensure they didn't just quickly scroll past
                  timeoutId = setTimeout(() => {
                      if (activeLesson?.id && !completedLessons.has(activeLesson.id)) {
                          handleMarkLessonComplete(activeLesson.id);
                          toast({ title: "Article Completed", description: "Your progress has been saved automatically." });
                      }
                  }, 2000);
              } else {
                  // If they scroll back up before 2 seconds, cancel the completion
                  if (timeoutId) {
                      clearTimeout(timeoutId);
                  }
              }
          },
          { threshold: 1.0 }
      );

      observer.observe(element);
      articleObserver.current = observer;

      return () => {
          if (timeoutId) clearTimeout(timeoutId);
          if (articleObserver.current) {
              articleObserver.current.disconnect();
          }
      };
  }, [activeLesson, handleMarkLessonComplete, completedLessons, toast]);

  const handleExamPassed = async () => {
    if (!activeLesson) return;

    const isFirstTime = await handleMarkLessonComplete(activeLesson.id);

    if (isFirstTime) {
      const { error } = await supabase.rpc("increment_user_xp", { amount: 50 });
      if (!error) {
        toast({
          title: "Level Up! 🌟",
          description: "You earned +50 XP for passing the Final Exam!",
          className: "bg-yellow-500 text-white border-none",
        });
      }
    }

    if (nextCourseData) {
      setTimeout(() => {
        setShowRecommendation(true);
      }, 1000);
    }
  };

  const handleCourseCompletion = useCallback(async () => {
    if (!user || !course) return;

    const { error } = await supabase.rpc("mark_course_completed", {
      p_course_id: course.id,
    });

    if (error) {
      console.error("Failed to mark course as complete", error);
      toast({
        title: "Error",
        description: "Could not save progress. Please try again.",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Course Completed! 🎓",
        description: "Congratulations! You earned +100 XP.",
        className: "bg-green-500 text-white border-none",
      });
      setProgressPercentage(100);
    }
  }, [user, course, toast]);

  const goToNextLesson = useCallback(async () => {
    if (isTransitioning || !course || !activeLesson) {
      return;
    }

    setIsTransitioning(true);
    await handleMarkLessonComplete(activeLesson.id);

    const allLessons = course.modules.flatMap((m) =>
        m.lessons.map((l) => ({ ...l, moduleId: m.id }))
    );
    const currentIndex = allLessons.findIndex((l) => l.id === activeLesson.id);

    if (currentIndex !== -1 && currentIndex < allLessons.length - 1) {
      const nextLesson = allLessons[currentIndex + 1];
      const nextModule = course.modules.find(
          (m) => m.id === nextLesson.moduleId
      );

      if (!nextModule) return;

      setActiveLesson(nextLesson);
      setActiveModule(nextModule);
      router.push(`/classroom/${courseId}?lesson=${nextLesson.id}`, {
        scroll: false,
      });

      const nextHasQuiz = nextLesson.has_quiz || (nextLesson.quiz_questions && nextLesson.quiz_questions[0]?.count > 0);

      if (nextLesson.has_assignment || nextHasQuiz) {
        setActiveTab("tasks");
        toast({
          title: "Activity Required",
          description: "This lesson has tasks to complete.",
        });
      } else if (nextLesson.type === "final_exam") {
        toast({
          title: "Final Exam",
          description: "Good luck on your final exam!",
        });
      } else {
        setActiveTab("lessons");
        toast({
          title: "Next Lesson",
          description: `Starting: ${nextLesson.title}`,
        });
      }
    } else {
      handleCourseCompletion();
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

  const goToPreviousLesson = useCallback(async () => {
    if (isTransitioning || !course || !activeLesson) return;

    setIsTransitioning(true);
    const allLessons = course.modules.flatMap((m) =>
        m.lessons.map((l) => ({ ...l, moduleId: m.id }))
    );
    const currentIndex = allLessons.findIndex((l) => l.id === activeLesson.id);

    if (currentIndex > 0) {
      const prevLesson = allLessons[currentIndex - 1];
      const prevModule = course.modules.find((m) => m.id === prevLesson.moduleId);

      if (!prevModule) return;

      setActiveLesson(prevLesson);
      setActiveModule(prevModule);
      router.push(`/classroom/${courseId}?lesson=${prevLesson.id}`, { scroll: false });
    }

    setIsTransitioning(false);
  }, [course, activeLesson, router, courseId, isTransitioning]);

  const handleLessonChange = (lesson: Lesson, module: Module) => {
    setActiveLesson(lesson);
    setActiveModule(module);
    router.push(`/classroom/${courseId}?lesson=${lesson.id}`, {
      scroll: false,
    });

    const lessonHasQuiz = lesson.has_quiz || (lesson.quiz_questions && lesson.quiz_questions[0]?.count > 0);

    if (lesson.has_assignment || lessonHasQuiz) {
      setActiveTab("tasks");
    } else {
      setActiveTab("lessons");
    }
  };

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

  // Helper boolean for current lesson quiz existence
  const currentLessonHasQuiz = activeLesson
      ? (activeLesson.has_quiz || (activeLesson.quiz_questions && activeLesson.quiz_questions[0]?.count > 0))
      : false;

  const allLessons = course ? course.modules.flatMap(m => m.lessons) : [];
  const currentLessonIndex = allLessons.findIndex(l => l.id === activeLesson?.id);
  const isFirstLesson = currentLessonIndex === 0;
  const isLastLesson = currentLessonIndex === allLessons.length - 1;

  const NavigationButtons = () => (
      <div className="flex items-center justify-center gap-4 py-8 border-t border-border mt-8 bg-card/30">
          <Button variant="outline" size="lg" onClick={goToPreviousLesson} disabled={isFirstLesson || isTransitioning} className="rounded-full shadow-sm hover:bg-accent/80 transition-colors px-6">
              <ChevronLeft className="w-5 h-5 mr-2" /> Previous Lesson
          </Button>
          <Button variant="default" size="lg" onClick={goToNextLesson} disabled={isLastLesson || isTransitioning} className="rounded-full shadow-sm px-6 bg-gradient-to-r from-primary to-indigo-600 hover:opacity-90 transition-opacity text-white">
              Next Lesson <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
      </div>
  );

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
        <div className="flex-1 flex flex-col min-w-0 h-full">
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
            <div className="flex items-center gap-3 hidden sm:flex px-4 py-1.5 rounded-full bg-muted/30 border border-border/50">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Progress
                </span>
                <div className="h-2 w-32 rounded-full bg-muted overflow-hidden relative shadow-inner">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-indigo-500 transition-all duration-500 ease-out"
                        style={{ width: `${progressPercentage}%` }}
                    />
                </div>
                <span className="text-xs font-bold text-primary w-8 text-right">
                  {progressPercentage}%
                </span>
            </div>
          </header>

          {activeLesson?.type === "final_exam" ? (
              <div className="flex-1 overflow-auto bg-muted/10 p-4 md:p-8">
                <div className="max-w-5xl mx-auto h-full">
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold tracking-tight">
                      Final Exam
                    </h2>
                    <p className="text-muted-foreground">
                      Complete this exam to earn your certificate. Good luck!
                    </p>
                  </div>
                  <FinalExam courseId={courseId} onPassed={handleExamPassed} />
                  <NavigationButtons />
                </div>
              </div>
          ) : activeLesson?.type === "quiz" ? (
              <div className="flex-1 overflow-auto bg-muted/5 p-4 md:p-8 flex justify-center items-start">
                  <div className="w-full max-w-4xl space-y-6">
                      <div className="flex items-center justify-between bg-card p-4 rounded-lg border shadow-sm">
                          <div>
                              <h2 className="text-2xl font-bold tracking-tight">{activeLesson.title}</h2>
                              <p className="text-muted-foreground text-sm mt-1">Complete the quiz below to test your knowledge.</p>
                          </div>
                          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20"><ListChecks className="w-4 h-4 mr-2"/> Quiz Mode</Badge>
                      </div>
                      <Card className="shadow-sm">
                          <CardContent className="pt-6">
                              <TasksQuiz lessonId={activeLesson.id} courseId={courseId} />
                          </CardContent>
                      </Card>
                      <NavigationButtons />
                  </div>
              </div>
          ) : activeLesson?.type === "assignment" ? (
               <div className="flex-1 overflow-auto bg-muted/5 p-4 md:p-8 flex justify-center items-start">
                  <div className="w-full max-w-4xl space-y-6">
                      <div className="flex items-center justify-between bg-card p-4 rounded-lg border shadow-sm">
                          <div>
                              <h2 className="text-2xl font-bold tracking-tight">{activeLesson.title}</h2>
                              <p className="text-muted-foreground text-sm mt-1">Complete the assignment to proceed.</p>
                          </div>
                          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20"><FileText className="w-4 h-4 mr-2"/> Assignment Mode</Badge>
                      </div>
                      <Card className="shadow-sm">
                          <CardContent className="pt-6">
                               <div className="mb-6 p-6 bg-muted/30 border rounded-lg">
                                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                                      <FileText className="w-5 h-5 text-primary" /> Instructions
                                    </h3>
                                    <div className="text-sm text-foreground whitespace-pre-wrap">
                                      {activeLesson.assignment_description || "No instructions provided."}
                                    </div>
                                </div>
                              <AssignmentSubmission
                                  courseId={courseId}
                                  lessonId={activeLesson.id}
                                  lessonTitle={activeLesson.title}
                                  assignmentDescription={activeLesson.assignment_description}
                              />
                          </CardContent>
                      </Card>
                      <NavigationButtons />
                  </div>
              </div>
          ) : activeLesson?.type === "article" ? (
               <div className="flex-1 overflow-auto bg-background p-4 md:p-8 flex justify-center items-start">
                  <div className="w-full max-w-4xl space-y-6">
                      <div className="flex items-center justify-between border-b pb-4 mb-6">
                          <h2 className="text-3xl font-bold tracking-tight font-serif">{activeLesson.title}</h2>
                          {activeLesson.pdf_url && (
                                <Button variant="outline" asChild>
                                    <a href={activeLesson.pdf_url} target="_blank" rel="noopener noreferrer">
                                      <FileText className="mr-2 h-4 w-4" /> Download PDF
                                    </a>
                                </Button>
                          )}
                      </div>

                      {activeLesson.pdf_url && (
                          <div className="w-full h-[75vh] border rounded-lg overflow-hidden shadow-sm bg-muted/20">
                               <iframe
                                src={activeLesson.pdf_url}
                                className="w-full h-full border-0"
                                title={`${activeLesson.title} PDF`}
                              />
                          </div>
                      )}

                      {activeLesson.content_url && (
                          <div className="prose prose-base md:prose-lg dark:prose-invert max-w-none prose-headings:font-serif pb-12">
                               <ReactMarkdown>{activeLesson.content_url}</ReactMarkdown>
                               <div ref={articleEndRef} className="h-4 w-full" aria-hidden="true" />
                          </div>
                      )}
                      <NavigationButtons />
                  </div>
              </div>
          ) : (
              <ResizablePanelGroup direction="horizontal" className="flex-1 h-full">
                <ResizablePanel defaultSize={60} minSize={30}>
                  <div className="flex h-full flex-col relative bg-black/5">
                    <div className="w-full aspect-video bg-black sticky top-0 z-10 shadow-md">
                      <VideoPlayer
                          url={activeLesson?.content_url || undefined}
                          title={activeLesson?.title}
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
                          {(currentLessonHasQuiz ||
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

                      <TabsContent
                          value="lessons"
                          className="flex-1 m-0 overflow-hidden flex flex-col"
                      >
                        <ScrollArea className="flex-1">
                          <div className="p-4 space-y-6">
                            {course.modules.map((module, mIndex) => (
                                <div key={module.id} className="space-y-2">
                                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider px-2">
                                    Module {mIndex + 1}: {module.title}
                                  </h3>
                                  <div className="space-y-1">
                                    {module.lessons.map((lesson) => {
                                      // حساب عدد الأسئلة لهذا الدرس
                                      const thisLessonHasQuiz = lesson.has_quiz || (lesson.quiz_questions && lesson.quiz_questions[0]?.count > 0);

                                      return (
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
                                            ) : lesson.type === "final_exam" ? (
                                                <Trophy className="h-4 w-4 text-yellow-600" />
                                            ) : (
                                                <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                                            )}
                                            <div className="flex-1 min-w-0">
                                              <p className="truncate">{lesson.title}</p>
                                              <div className="flex gap-2 mt-0.5">
                                                {lesson.type === "final_exam" ? (
                                                    <Badge
                                                        variant="destructive"
                                                        className="text-[9px] h-3 px-1"
                                                    >
                                                      Exam
                                                    </Badge>
                                                ) : (
                                                    <span className="text-[10px] text-muted-foreground">
                                          {lesson.duration}m
                                        </span>
                                                )}
                                                {thisLessonHasQuiz && (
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
                                      )})}
                                  </div>
                                </div>
                            ))}
                          </div>
                        </ScrollArea>
                        <div className="p-4 border-t bg-background shrink-0">
                             <NavigationButtons />
                        </div>
                      </TabsContent>

                      <TabsContent
                          value="tasks"
                          className="flex-1 m-0 overflow-hidden bg-muted/5"
                      >
                        <ScrollArea className="h-full p-4">
                          <div className="space-y-6">



                            {currentLessonHasQuiz ? (
                                <Card>
                                  <CardContent className="pt-6">
                                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                                      <CheckCircle2 className="w-5 h-5 text-primary" />{" "}
                                      Lesson Quiz
                                    </h3>
                                    {activeLesson && (
                                        <TasksQuiz lessonId={activeLesson.id} courseId={courseId} />
                                    )}
                                  </CardContent>
                                </Card>
                            ) : (
                                <div className="text-center p-4 text-muted-foreground text-sm border rounded-lg border-dashed">
                                  No quiz for this lesson.
                                </div>
                            )}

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
                            onTerminalChange={(out) => setTerminalOutput(out)}
                        />
                      </TabsContent>
                      <TabsContent
                          value="ai-grader"
                          className="flex-1 h-full w-full overflow-hidden"
                      >
                        <ClassroomAI
                            terminalOutput={terminalOutput}
                            language={selectedWorkspaceLanguage.language}
                            challengeGoal={activeLesson?.title}
                        />
                      </TabsContent>
                    </Tabs>
                  </div>
                </ResizablePanel>
              </ResizablePanelGroup>
          )}

          {/* ✅ مكون التوصية في النهاية */}
          <CourseRecommendation
              open={showRecommendation}
              onClose={() => setShowRecommendation(false)}
              nextCourse={nextCourseData}
          />
        </div>
      </div>
  );
}