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
  GraduationCap,
  Bell,
  User,
  Calendar,
  Share2,
  Search,
  MoreHorizontal,
  MessageSquare,
  Minimize2,
  Maximize2,
  X,
  FolderOpen,
  MessageCircle
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  quiz_questions?: { count: number }[];
  has_assignment?: boolean;
  quiz_question?: string;
  quiz_options?: QuizOption[];
  quiz_correct_answer?: string;
  assignment_description?: string;
  moduleId?: string;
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
  const [activeTab, setActiveTab] = useState("tasks");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(
    new Set()
  );
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState(supportedLanguages[0]);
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
          timeoutId = setTimeout(() => {
            if (activeLesson?.id && !completedLessons.has(activeLesson.id)) {
              handleMarkLessonComplete(activeLesson.id);
              toast({ title: "Article Completed", description: "Your progress has been saved automatically." });
            }
          }, 2000);
        } else {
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
          className: "bg-yellow-500 text-foreground border-none",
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
        className: "bg-green-500 text-foreground border-none",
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
        setActiveTab("overview");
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
      setActiveTab("overview");
    }
  };

  useEffect(() => {
    if (!course || course.modules.length === 0) {
      setProgressPercentage(0);
      return;
    }

    let courseLessonCount = 0;
    let completedCourseLessonCount = 0;

    course.modules.forEach(mod => {
        mod.lessons.forEach(lesson => {
            courseLessonCount++;
            if (completedLessons.has(lesson.id)) {
                completedCourseLessonCount++;
            }
        });
    });

    if (courseLessonCount === 0) {
      setProgressPercentage(0);
      return;
    }

    const percentage = Math.round((completedCourseLessonCount / courseLessonCount) * 100);
    setProgressPercentage(Math.min(percentage, 100));
  }, [completedLessons, course]);

  const currentLessonHasQuiz = activeLesson
    ? (activeLesson.has_quiz || (activeLesson.quiz_questions && activeLesson.quiz_questions[0]?.count > 0))
    : false;

  const allLessons = course ? course.modules.flatMap(m => m.lessons) : [];
  const currentLessonIndex = allLessons.findIndex(l => l.id === activeLesson?.id);
  const isFirstLesson = currentLessonIndex === 0;
  const isLastLesson = currentLessonIndex === allLessons.length - 1;


  const NavigationButtons = () => (
      <div className="flex items-center justify-center gap-4 py-8 border-t border-border mt-8 bg-transparent">
          <Button variant="outline" size="lg" onClick={goToPreviousLesson} disabled={isFirstLesson || isTransitioning} className="rounded-xl shadow-sm hover:bg-[#3A3D45] transition-colors px-6 text-muted-foreground border-border hover:text-foreground bg-transparent">
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous
          </Button>
          <Button variant="default" size="lg" onClick={goToNextLesson} disabled={isLastLesson || isTransitioning} className="rounded-xl shadow-sm px-6 bg-teal-500 text-foreground hover:bg-teal-600 transition-colors">
              Next <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
      </div>
  );

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!isEnrolled || !course) {
    return (
      <div className="flex h-screen flex-col lg:flex-row items-center justify-center bg-background p-4 text-foreground">
        <Card className="w-full max-w-md text-center border-destructive/20 bg-muted border-none text-foreground">
          <CardContent className="pt-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold">Access Denied</h2>
            <p className="text-muted-foreground">
              Please enroll in this course to access the content.
            </p>
            <Button onClick={() => router.push("/courses")} className="bg-purple-600 hover:bg-purple-700 text-foreground">
              Browse Courses
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background text-foreground font-sans overflow-hidden">
      {/* Top Header */}
      <header className="flex h-16 items-center justify-between px-4 lg:px-6 bg-card border-b border-border shrink-0 z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center font-bold text-primary-foreground">
              S
            </div>
            <span className="font-bold text-foreground hidden sm:block tracking-tight">Sea Code Academy</span>
          </div>
          <Link href="/dashboard" className="hidden sm:flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" /> Course Overview
          </Link>
        </div>

        <div className="flex items-center gap-4 lg:gap-6">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-muted-foreground tracking-wider hidden sm:block">
              {Math.min(progressPercentage, 100)}% COMPLETE
            </span>
            <div className="w-24 lg:w-32 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
                style={{ width: `${Math.min(progressPercentage, 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-4 border-l border-border pl-4 lg:pl-6">
            <button className="text-muted-foreground hover:text-foreground transition-colors hidden sm:block">
              <GraduationCap className="w-5 h-5" />
            </button>
            <button className="text-muted-foreground hover:text-foreground transition-colors relative">
              <Bell className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center border border-border overflow-hidden">
               {(user as any)?.user_metadata?.avatar_url ? (
                   <img src={(user as any).user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                   <User className="w-4 h-4 text-foreground" />
               )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout 2-Column */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden relative">

        {/* Left Content Area (Main Viewer) */}
        <div className="flex-1 flex flex-col h-auto lg:h-full bg-background overflow-y-auto overflow-x-hidden relative transition-all duration-300">

          {/* Active Lesson Header & Focus Toggle */}
          <div className="px-6 lg:px-10 pt-6 pb-4 flex items-start justify-between shrink-0">
            <div>
              <div className="flex items-center gap-3 mb-1">
                 <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center shadow-sm">
                    {activeLesson?.type === 'video' ? <PlayCircle className="w-5 h-5 text-primary" /> :
                     activeLesson?.type === 'article' ? <FileText className="w-5 h-5 text-purple-500" /> :
                     <ListChecks className="w-5 h-5 text-amber-500" />}
                 </div>
                 <div>
                    <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{course.title}</h2>
                    <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-2">
                      <span className="text-primary">{activeModule?.title.split('/')[0] || `Module`}</span>
                      <span className="text-muted-foreground">/</span>
                      {activeLesson?.title}
                    </h1>
                 </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="hidden lg:flex items-center gap-2 text-muted-foreground hover:text-foreground border-border bg-card shadow-sm rounded-xl"
                >
                    {isSidebarOpen ? (
                        <><Maximize2 className="w-4 h-4" /> <span className="hidden xl:inline">Focus Mode</span></>
                    ) : (
                        <><Minimize2 className="w-4 h-4" /> <span className="hidden xl:inline">Show Sidebar</span></>
                    )}
                </Button>
            </div>
          </div>

          {/* Media/Content Container */}
          <div className="px-4 lg:px-10 flex-1 overflow-hidden flex flex-col pb-6">
            <div className={`w-full ${activeLesson?.type === 'video' ? 'aspect-video' : 'flex-1'} bg-card rounded-2xl overflow-hidden shadow-sm border border-border shrink-0 flex items-center justify-center relative`}>
               {activeLesson?.type === "video" ? (
                  <VideoPlayer
                      url={activeLesson?.content_url || undefined}
                      title={activeLesson?.title}
                      onVideoEnd={goToNextLesson}
                  />
               ) : activeLesson?.type === "final_exam" ? (
                  <div className="w-full h-full overflow-auto bg-background p-6 lg:p-12">
                     <FinalExam courseId={courseId} onPassed={handleExamPassed} />
                     <NavigationButtons />
                  </div>
               ) : activeLesson?.type === "quiz" ? (
                  <div className="w-full h-full overflow-auto bg-background p-6 lg:p-12 flex flex-col items-center justify-center">
                     <div className="w-full max-w-3xl">
                         <TasksQuiz lessonId={activeLesson.id} courseId={courseId} />
                     </div>
                  </div>
               ) : activeLesson?.type === "assignment" ? (
                  <div className="w-full h-full overflow-auto bg-background p-6 lg:p-12 flex flex-col items-center justify-start">
                      <div className="w-full max-w-3xl">
                          <div className="mb-8 p-6 bg-muted/50 border border-border rounded-xl">
                              <h3 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                                <FileText className="w-5 h-5 text-muted-foreground" /> Instructions
                              </h3>
                              <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                                {activeLesson.assignment_description || "No instructions provided."}
                              </div>
                          </div>
                          <AssignmentSubmission courseId={courseId} lessonId={activeLesson.id} lessonTitle={activeLesson.title} assignmentDescription={activeLesson.assignment_description} />
                      </div>
                  </div>
               ) : activeLesson?.type === "article" ? (
                  <div className="w-full h-full overflow-auto bg-background p-6 lg:p-12">
                       <div className="prose prose-invert max-w-4xl mx-auto">
                           {activeLesson.pdf_url && (
                              <iframe src={activeLesson.pdf_url} className="w-full h-[60vh] border-0 mb-8 rounded-xl shadow-sm ring-1 ring-border" title="PDF" />
                           )}
                           {activeLesson.content_url && (
                               <ReactMarkdown>{activeLesson.content_url}</ReactMarkdown>
                           )}
                           <div ref={articleEndRef} className="h-4 w-full" aria-hidden="true" />
                           <NavigationButtons />
                       </div>
                  </div>
               ) : null}
            </div>
            {/* If video, we still need nav buttons below it */}
            {activeLesson?.type === 'video' && <NavigationButtons />}
          </div>
        </div>

        {/* Right Sidebar (Tabs & Curriculum) */}
        <div className={`
            ${isSidebarOpen ? 'w-full lg:w-[400px] xl:w-[480px] lg:border-l' : 'w-0 lg:border-l-0 overflow-hidden'}
            bg-card border-border flex flex-col shrink-0 z-10 transition-all duration-300 shadow-[0_-4px_24px_-10px_rgba(0,0,0,0.05)] lg:shadow-[-4px_0_24px_-10px_rgba(0,0,0,0.05)]
            h-auto lg:h-full border-t lg:border-t-0
        `}>
            {/* Top Interactive Tabs inside Sidebar */}
            <div className="flex flex-col border-b border-border bg-background/50">
               <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col w-full">
                  <div className="flex items-center justify-between border-b border-border px-2 pt-2">
                      <TabsList className="bg-transparent h-auto p-0 flex gap-4 overflow-x-auto no-scrollbar">
                        <TabsTrigger value="tasks" className="text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3 px-2 shadow-none whitespace-nowrap">
                          Tasks
                          {(currentLessonHasQuiz || activeLesson?.has_assignment) && (
                              <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-primary inline-block mb-0.5" />
                          )}
                        </TabsTrigger>
                        <TabsTrigger value="workspace" className="text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3 px-2 shadow-none whitespace-nowrap">
                          Workspace
                        </TabsTrigger>
                        <TabsTrigger value="ai-grader" className="text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3 px-2 shadow-none whitespace-nowrap">
                          AI Tutor
                        </TabsTrigger>
                        <TabsTrigger value="resources" className="text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3 px-2 shadow-none whitespace-nowrap">
                          Resources
                        </TabsTrigger>
                      </TabsList>
                  </div>

                  <div className="h-[300px] overflow-hidden bg-background">
                      <TabsContent value="tasks" className="m-0 h-full">
                          <ScrollArea className="h-full p-4">
                            {currentLessonHasQuiz ? (
                                <TasksQuiz lessonId={activeLesson?.id || ''} courseId={courseId} />
                            ) : activeLesson?.has_assignment ? (
                                <AssignmentSubmission courseId={courseId} lessonId={activeLesson?.id || ''} lessonTitle={activeLesson?.title || ''} assignmentDescription={activeLesson?.assignment_description} />
                            ) : (
                                <div className="text-muted-foreground text-sm text-center py-10 flex flex-col items-center gap-3">
                                    <ListChecks className="w-8 h-8 opacity-20" />
                                    No tasks for this lesson.
                                </div>
                            )}
                          </ScrollArea>
                      </TabsContent>

                      <TabsContent value="workspace" className="m-0 h-full border-t border-border">
                         <CodeWorkspace code={workspaceCode} setCode={setWorkspaceCode} selectedLanguage={selectedWorkspaceLanguage} onLanguageChange={handleWorkspaceLanguageChange} supportedLanguages={supportedLanguages} onTerminalChange={setTerminalOutput} />
                      </TabsContent>

                      <TabsContent value="ai-grader" className="m-0 h-full border-t border-border">
                         <ClassroomAI terminalOutput={terminalOutput} language={selectedWorkspaceLanguage.language} challengeGoal={activeLesson?.title} />
                      </TabsContent>

                      <TabsContent value="resources" className="m-0 h-full p-6">
                         <div className="space-y-4">
                             <h3 className="font-bold text-sm text-foreground mb-4 flex items-center gap-2">
                                <FolderOpen className="w-4 h-4 text-muted-foreground" /> Available Downloads
                             </h3>
                             {activeLesson?.pdf_url ? (
                                 <a href={activeLesson.pdf_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 bg-muted rounded-xl hover:bg-muted/80 transition-colors border border-border">
                                     <div className="flex items-center gap-3">
                                         <FileText className="w-5 h-5 text-primary" />
                                         <span className="text-sm font-medium text-foreground">Lesson Slide Deck (PDF)</span>
                                     </div>
                                     <ArrowRight className="w-4 h-4 text-muted-foreground" />
                                 </a>
                             ) : (
                                 <div className="text-sm text-muted-foreground text-center py-8">No specific resources attached to this lesson.</div>
                             )}
                         </div>
                      </TabsContent>
                  </div>
               </Tabs>
            </div>

            {/* Bottom half: Curriculum Playlist */}
            <div className="flex-1 flex flex-col min-h-0 bg-card border-t border-border">
                <div className="p-4 border-b border-border bg-background flex items-center justify-between">
                    <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                        <ListChecks className="w-4 h-4 text-primary" /> Course Playlist
                    </h3>
                </div>

                <ScrollArea className="flex-1 px-3 py-3">
                    <div className="space-y-4">
                       {course.modules.map((module, mIndex) => {
                           return (
                           <div key={module.id} className="rounded-xl overflow-hidden bg-background border border-border shadow-sm">
                               <div className="px-4 py-3 flex items-center gap-3 bg-muted/30 border-b border-border">
                                   <div className="w-6 h-6 rounded-md bg-card border border-border text-foreground flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                                       {mIndex + 1}
                                   </div>
                                   <h3 className="font-bold text-foreground tracking-wide text-xs">{module.title}</h3>
                               </div>

                               <div className="py-1">
                                   {module.lessons.map((lesson) => {
                                       const isActive = activeLesson?.id === lesson.id;
                                       const isCompleted = completedLessons.has(lesson.id);

                                       return (
                                       <div
                                          key={lesson.id}
                                          onClick={() => handleLessonChange(lesson, module)}
                                          className={`relative px-4 py-2.5 flex items-center gap-3 cursor-pointer transition-colors ${isActive ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/50'}`}
                                       >
                                           {isActive && (
                                               <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary" />
                                           )}

                                           <div className="shrink-0 w-4 flex justify-center">
                                              {isActive ? (
                                                  <PlayCircle className="w-4 h-4 text-primary" />
                                              ) : isCompleted ? (
                                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                              ) : (
                                                  <div className="w-3.5 h-3.5 rounded-full border-2 border-muted-foreground/40" />
                                              )}
                                           </div>

                                           <div className="flex-1 min-w-0">
                                               <p className={`text-xs font-medium truncate ${isActive ? 'text-primary font-bold' : isCompleted ? 'text-muted-foreground line-through decoration-muted-foreground/40' : 'text-foreground'}`}>
                                                   {lesson.title}
                                               </p>
                                           </div>

                                           <div className="shrink-0 text-[10px] font-medium text-muted-foreground">
                                               {lesson.duration ? `${lesson.duration}m` : ''}
                                           </div>
                                       </div>
                                   )})}
                               </div>
                           </div>
                       )})}
                    </div>
                </ScrollArea>
            </div>
        </div>
      </div>

      {/* Floating Action Button: Live Chat */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4">
         {isChatOpen && (
             <div className="w-[350px] h-[500px] bg-card border border-border shadow-2xl rounded-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-5 fade-in duration-200">
                 <div className="flex items-center justify-between p-4 border-b border-border bg-background">
                     <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-primary" /> Live Class Chat
                     </h3>
                     <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-muted-foreground hover:text-foreground" onClick={() => setIsChatOpen(false)}>
                         <X className="w-4 h-4" />
                     </Button>
                 </div>
                 <div className="flex-1 overflow-hidden bg-background">
                     <LiveChat courseId={courseId} isInstructor={!!(user && course && user.id === course.instructor_id)} />
                 </div>
             </div>
         )}

         <Button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`h-14 w-14 rounded-full shadow-xl transition-transform hover:scale-105 flex items-center justify-center ${isChatOpen ? 'bg-muted text-foreground hover:bg-muted/80' : 'bg-primary text-primary-foreground hover:bg-primary/90'}`}
         >
             {isChatOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
         </Button>
      </div>

      <CourseRecommendation open={showRecommendation} onClose={() => setShowRecommendation(false)} nextCourse={nextCourseData} />
    </div>
  );
}

function ChevronDownIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
