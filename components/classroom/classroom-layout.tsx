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
  MessageCircle,
  Circle,
  BookOpen,
  Terminal,
  Sparkles,
  Maximize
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
import { NotesTool } from "./tools/notes-tool";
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
  const [activeTab, setActiveTab] = useState("lesson");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRightPanel, setActiveRightPanel] = useState<"curriculum" | "task" | "ai">("curriculum");
  const [isOverviewOpen, setIsOverviewOpen] = useState(false);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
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
        setActiveTab("lesson");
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
        setActiveTab("lesson");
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
      setActiveTab("lesson");
    } else {
      setActiveTab("lesson");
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
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-[#0a0a0a]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!isEnrolled || !course) {
    return (
      <div className="flex h-screen flex-col lg:flex-row items-center justify-center bg-gray-50 dark:bg-[#0a0a0a] p-4 text-foreground">
        <Card className="w-full max-w-md text-center border-destructive/20 bg-white dark:bg-[#111] border-none text-foreground">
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
    <div className="flex h-screen flex-col bg-gray-50 dark:bg-[#0a0a0a] text-foreground font-sans overflow-hidden">
      {/* Top Header */}
      <header className="flex h-16 items-center justify-between px-4 lg:px-6 bg-white dark:bg-[#111] shrink-0 z-20 border-b border-gray-200 dark:border-white/5">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="font-bold text-foreground text-xl tracking-tight text-red-500">SeaCode</span>
          </Link>
          <Link href="/dashboard" className="hidden sm:flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors ml-2">
            <ChevronLeft className="w-4 h-4 mr-1" /> Course Overview
          </Link>
        </div>

        <div className="flex items-center gap-4 lg:gap-6">
          {/* Circular Progress */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-white/10" />
                <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-purple-500" strokeDasharray={`${Math.min(progressPercentage, 100)} 100`} strokeDashoffset="0" />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-[10px] font-bold leading-none">{Math.min(progressPercentage, 100)}%</span>
              </div>
            </div>
            <span className="text-xs font-semibold text-muted-foreground hidden sm:block">Progress</span>
          </div>

          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-white/5 pl-4 lg:pl-6">
            <button onClick={() => { setActiveRightPanel(activeRightPanel === 'task' ? 'curriculum' : 'task'); setIsSidebarOpen(true); }} className={`transition-colors ${activeRightPanel === 'task' ? 'text-purple-500' : 'text-muted-foreground hover:text-foreground'}`} title="Tasks">
              <Circle className="w-5 h-5" />
            </button>
            <button onClick={() => setIsOverviewOpen(true)} className="text-muted-foreground hover:text-foreground transition-colors" title="Overview">
              <BookOpen className="w-5 h-5" />
            </button>
            <button onClick={() => setIsWorkspaceOpen(true)} className="text-muted-foreground hover:text-foreground transition-colors" title="Workspace">
              <Terminal className="w-5 h-5" />
            </button>
            <button onClick={() => { setActiveRightPanel(activeRightPanel === 'ai' ? 'curriculum' : 'ai'); setIsSidebarOpen(true); }} className={`transition-colors relative ${activeRightPanel === 'ai' ? 'text-purple-500' : 'text-muted-foreground hover:text-foreground'}`} title="AI Tutor">
              <Sparkles className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 bg-purple-900/20 rounded-full flex items-center justify-center ring-1 ring-white/10 overflow-hidden ml-2">
               {(user as any)?.user_metadata?.avatar_url ? (
                   <img src={(user as any).user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                   <User className="w-4 h-4 text-purple-500" />
               )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout 2-Column */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden relative">

        {/* Left Content Area (Main Viewer) */}
        <div className="flex-1 flex flex-col h-auto lg:h-full bg-gray-50 dark:bg-[#0a0a0a] lg:overflow-y-auto overflow-x-hidden relative transition-all duration-300">

          {/* Active Lesson Header & Focus Toggle */}
          <div className="px-6 lg:px-10 pt-6 pb-4 flex items-start justify-between shrink-0">
            <div>
              <h2 className="text-3xl font-bold text-foreground tracking-tight mb-1">{course.title}</h2>
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {activeModule?.title || 'Web & HTML Intro'} &bull; Week 1
              </h3>
            </div>

            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="hidden lg:flex items-center gap-2 bg-[#ff5a36] hover:bg-[#ff5a36]/90 text-white rounded-full font-semibold px-6 shadow-[0_0_15px_rgba(255,90,54,0.3)] transition-all"
                >
                    {isSidebarOpen ? (
                        <>Focus Mode</>
                    ) : (
                        <>Show Sidebar</>
                    )}
                </Button>
            </div>
          </div>


          {/* Media/Content Container */}
          <div className="px-4 lg:px-10 flex-1 lg:overflow-hidden flex flex-col pb-6 min-h-[500px]">
            <div className={`w-full h-full min-h-[400px] bg-white dark:bg-[#111] rounded-2xl overflow-hidden shrink-0 flex flex-col relative ring-1 ring-white/5`}>
               {activeTab === "lesson" && (
                 <div className="flex flex-col h-full overflow-hidden">
                     {activeLesson?.type === "video" ? (
                         <div className="w-full aspect-video bg-black shrink-0 flex items-center justify-center border-b border-gray-200 dark:border-white/5">
                           <VideoPlayer
                               url={activeLesson?.content_url || undefined}
                               title={activeLesson?.title}
                               onVideoEnd={goToNextLesson}
                           />
                         </div>
                     ) : activeLesson?.type === "final_exam" ? (
                        <div className="w-full flex-1 overflow-auto bg-gray-50 dark:bg-[#0a0a0a] p-6 lg:p-12 border-b border-gray-200 dark:border-white/5">
                           <FinalExam courseId={courseId} onPassed={handleExamPassed} />
                        </div>
                     ) : activeLesson?.type === "quiz" ? (
                        <div className="w-full flex-1 overflow-auto bg-gray-50 dark:bg-[#0a0a0a] p-6 lg:p-12 flex flex-col items-center justify-start border-b border-gray-200 dark:border-white/5">
                           <div className="w-full max-w-3xl">
                               <TasksQuiz lessonId={activeLesson.id} courseId={courseId} />
                           </div>
                        </div>
                     ) : activeLesson?.type === "assignment" ? (
                        <div className="w-full flex-1 overflow-auto bg-gray-50 dark:bg-[#0a0a0a] p-6 lg:p-12 flex flex-col items-center justify-start border-b border-gray-200 dark:border-white/5">
                            <div className="w-full max-w-3xl">
                                <div className="mb-4 p-6 bg-white dark:bg-[#111] rounded-xl ring-1 ring-white/5">
                                    <h3 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                                      <FileText className="w-5 h-5 text-purple-500" /> Instructions
                                    </h3>
                                    <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                                      {activeLesson.assignment_description || "No instructions provided."}
                                    </div>
                                </div>
                                <AssignmentSubmission courseId={courseId} lessonId={activeLesson.id} lessonTitle={activeLesson.title} assignmentDescription={activeLesson.assignment_description} />
                            </div>
                        </div>
                     ) : activeLesson?.type === "article" ? (
                        <div className="w-full flex-1 overflow-auto bg-white dark:bg-[#0a0a0a] p-8 lg:p-16 border-b border-gray-200 dark:border-white/5">
                             <div className="prose dark:prose-invert prose-lg max-w-full w-full mx-auto prose-headings:font-bold prose-headings:text-purple-600 dark:prose-headings:text-purple-400 prose-h1:text-4xl prose-h2:text-3xl prose-h3:text-2xl prose-p:leading-relaxed prose-a:text-purple-500 hover:prose-a:text-purple-400">
                                 {activeLesson.pdf_url && (
                                    <iframe src={activeLesson.pdf_url} className="w-full h-[30vh] border-0 mb-8 rounded-xl shadow-sm ring-1 ring-border" title="PDF" />
                                  )}
                                 {activeLesson.content_url && (
                                     <ReactMarkdown>{activeLesson.content_url}</ReactMarkdown>
                                 )}
                                 <div ref={articleEndRef} className="h-4 w-full" aria-hidden="true" />
                             </div>
                        </div>
                     ) : null}

                     <div className="flex-1 overflow-hidden flex flex-col bg-gray-50 dark:bg-[#0a0a0a]">

                     </div>
                 </div>
               )}

            </div>
          </div>
        </div>

        {/* Right Sidebar (Curriculum) */}
        <div className={`
            ${isSidebarOpen ? 'w-full lg:w-[400px] xl:w-[480px] lg:border-l lg:border-gray-200 dark:border-white/5 h-auto min-h-[500px]' : 'w-0 h-0 lg:h-full lg:border-l-0 overflow-hidden'}
            bg-white dark:bg-[#111] flex flex-col shrink-0 z-10 transition-all duration-300
            lg:h-full border-t border-gray-200 dark:border-white/5 lg:border-t-0
        `}>
            {/* Dynamic Right Panel Content */}
            <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#111]">
                {activeRightPanel === "curriculum" && (
                  <>
                    <div className="p-6 pb-2 border-b border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-[#0a0a0a]">
                        <h3 className="font-bold text-lg text-foreground tracking-tight uppercase">
                            WEB & HTML INTRO
                        </h3>
                    </div>

                <ScrollArea className="flex-1 px-4 py-4 pb-24">
                    <div className="space-y-4">
                       {course.modules.map((module, mIndex) => {
                           const isActiveModule = activeModule?.id === module.id;
                           // Mocking the locked state for demonstration based on the prompt's request
                           // In a real scenario, this would be computed based on user progress and module requirements.
                           const isLocked = mIndex > 0; // Lock modules after the first one for the visual requirement

                           return (
                           <div key={module.id} className={`rounded-xl overflow-hidden ${isLocked ? 'bg-black/50 opacity-60' : 'bg-white dark:bg-[#111]'} shadow-sm ring-1 ring-white/5`}>
                               <div className="px-4 py-4 flex items-center justify-between bg-white dark:bg-[#111] border-b border-gray-200 dark:border-white/5">
                                   <div className="flex items-center gap-4">
                                       <div className="w-8 h-8 rounded-full bg-[#222] ring-1 ring-white/10 text-foreground flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                                           {mIndex + 1}
                                       </div>
                                       <h3 className={`font-bold tracking-wide text-sm ${isLocked ? 'text-muted-foreground' : 'text-foreground'}`}>
                                          {isLocked ? (mIndex === 1 ? 'ANIMATIC ANTICS' : 'CUT TO THE CHASE') : module.title}
                                       </h3>
                                   </div>
                                   {isLocked && <Lock className="w-4 h-4 text-muted-foreground" />}
                               </div>

                               {!isLocked && (
                               <div className="py-2">
                                   {module.lessons.map((lesson, lIndex) => {
                                       const isActive = activeLesson?.id === lesson.id;
                                       const isCompleted = completedLessons.has(lesson.id);

                                       return (
                                       <div
                                          key={lesson.id}
                                          onClick={() => handleLessonChange(lesson, module)}
                                          className={`relative px-4 py-3 flex items-center justify-between cursor-pointer transition-colors ${isActive ? 'bg-purple-900/20 hover:bg-purple-900/30' : 'hover:bg-white/5'}`}
                                       >
                                           {isActive && (
                                               <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-purple-500" />
                                           )}

                                           <div className="flex items-center gap-4">
                                               <div className="shrink-0 w-6 flex justify-center">
                                                  {isActive ? (
                                                      <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center shadow-[0_0_10px_rgba(168,85,247,0.4)]">
                                                        <PlayCircle className="w-4 h-4 text-white" />
                                                      </div>
                                                  ) : isCompleted ? (
                                                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                                                  ) : (
                                                      <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/40" />
                                                  )}
                                               </div>

                                               <div className="flex-1 min-w-0">
                                                   <p className={`text-sm font-medium truncate ${isActive ? 'text-purple-400 font-bold' : isCompleted ? 'text-muted-foreground line-through decoration-muted-foreground/40' : 'text-foreground'}`}>
                                                       {lIndex === 0 && !lesson.title.toLowerCase().includes('heading') ? 'headings & Paragraphs & images' : lesson.title}
                                                   </p>
                                               </div>
                                           </div>

                                           <div className="shrink-0 text-xs font-semibold text-muted-foreground ml-4">
                                               {lesson.duration ? `${lesson.duration}M` : '29M'}
                                           </div>
                                       </div>
                                   )})}
                               </div>
                               )}
                           </div>
                       )})}
                    </div>
                </ScrollArea>
                  </>
                )}

                {activeRightPanel === "task" && (
                  <div className="flex flex-col h-full w-full bg-white dark:bg-[#111]">
                     <div className="p-6 pb-4 border-b border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-[#0a0a0a] flex items-center justify-between">
                        <h3 className="font-bold text-lg text-foreground tracking-tight uppercase">
                            LESSON TASKS
                        </h3>
                        <Button variant="ghost" size="icon" onClick={() => setActiveRightPanel('curriculum')}>
                           <X className="w-4 h-4" />
                        </Button>
                     </div>
                     <div className="flex-1 overflow-y-auto p-6">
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
                     </div>
                  </div>
                )}

                {activeRightPanel === "ai" && (
                  <div className="flex flex-col h-full w-full bg-white dark:bg-[#111]">
                     <div className="p-6 pb-4 border-b border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-[#0a0a0a] flex items-center justify-between">
                        <h3 className="font-bold text-lg text-foreground tracking-tight uppercase flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-purple-500" /> AI TUTOR
                        </h3>
                        <Button variant="ghost" size="icon" onClick={() => setActiveRightPanel('curriculum')}>
                           <X className="w-4 h-4" />
                        </Button>
                     </div>
                     <div className="flex-1 overflow-hidden">
                         <ClassroomAI terminalOutput={terminalOutput} language={selectedWorkspaceLanguage.language} challengeGoal={activeLesson?.title} />
                     </div>
                  </div>
                )}
            </div>
        </div>
      </div>



      {/* Floating Action Button: Live Chat */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-4 lg:bottom-10 lg:right-10">
         {isChatOpen && (
             <div className="w-[350px] h-[500px] bg-white dark:bg-[#111] ring-1 ring-white/10 shadow-2xl rounded-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-5 fade-in duration-200">
                 <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-[#0a0a0a]">
                     <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-purple-500" /> Live Class Chat
                     </h3>
                     <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-muted-foreground hover:text-foreground" onClick={() => setIsChatOpen(false)}>
                         <X className="w-4 h-4" />
                     </Button>
                 </div>
                 <div className="flex-1 overflow-hidden bg-gray-50 dark:bg-[#0a0a0a]">
                     <LiveChat courseId={courseId} isInstructor={!!(user && course && user.id === course.instructor_id)} />
                 </div>
             </div>
         )}

         <Button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`h-14 w-14 rounded-full shadow-xl transition-transform hover:scale-105 flex items-center justify-center ${isChatOpen ? 'bg-[#222] text-foreground hover:bg-[#333]' : 'bg-[#ff5a36] text-white hover:bg-[#ff5a36]/90'}`}
         >
             {isChatOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
         </Button>
      </div>

      <CourseRecommendation open={showRecommendation} onClose={() => setShowRecommendation(false)} nextCourse={nextCourseData} />

      {/* Overview Modal */}
      {isOverviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 rounded-2xl p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
             <Button variant="ghost" size="icon" className="absolute top-4 right-4 text-muted-foreground" onClick={() => setIsOverviewOpen(false)}>
                <X className="w-5 h-5" />
             </Button>
             <h2 className="text-2xl font-bold text-foreground mb-2">Course Overview</h2>
             <p className="text-muted-foreground leading-relaxed mb-6">
                This course covers all aspects of {course?.title}. You'll explore key concepts and practical implementations throughout the {course?.modules?.length} modules.
             </p>
             <div className="space-y-4">
                <div className="flex justify-between p-4 bg-white/5 rounded-xl border border-gray-200 dark:border-white/5">
                   <span className="text-muted-foreground">Instructor</span>
                   <span className="font-semibold text-foreground">John Doe</span>
                </div>
                <div className="flex justify-between p-4 bg-white/5 rounded-xl border border-gray-200 dark:border-white/5">
                   <span className="text-muted-foreground">Completion</span>
                   <span className="font-semibold text-purple-400">{Math.min(progressPercentage, 100)}%</span>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Workspace Fullscreen Modal */}
      {isWorkspaceOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-gray-50 dark:bg-[#0a0a0a] animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between p-4 bg-white dark:bg-[#111] border-b border-gray-200 dark:border-white/10 shrink-0">
             <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                     <Terminal className="w-4 h-4 text-purple-500" />
                 </div>
                 <h2 className="text-lg font-bold text-foreground tracking-tight">Code Workspace</h2>
             </div>
             <div className="flex items-center gap-2">
                 <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
                    <Maximize className="w-4 h-4" /> Fullscreen
                 </Button>
                 <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground ml-2" onClick={() => setIsWorkspaceOpen(false)}>
                    <X className="w-5 h-5" />
                 </Button>
             </div>
          </div>
          <div className="flex-1 overflow-hidden">
             <CodeWorkspace code={workspaceCode} setCode={setWorkspaceCode} selectedLanguage={selectedWorkspaceLanguage} onLanguageChange={handleWorkspaceLanguageChange} supportedLanguages={supportedLanguages} onTerminalChange={setTerminalOutput} />
          </div>
        </div>
      )}

    </div>
  );
}
