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
  MoreHorizontal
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
  const [activeTab, setActiveTab] = useState("overview");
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
          className: "bg-yellow-500 text-gray-900 dark:text-gray-100 border-none",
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
        className: "bg-green-500 text-gray-900 dark:text-gray-100 border-none",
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

  const currentLessonHasQuiz = activeLesson
    ? (activeLesson.has_quiz || (activeLesson.quiz_questions && activeLesson.quiz_questions[0]?.count > 0))
    : false;

  const allLessons = course ? course.modules.flatMap(m => m.lessons) : [];
  const currentLessonIndex = allLessons.findIndex(l => l.id === activeLesson?.id);
  const isFirstLesson = currentLessonIndex === 0;
  const isLastLesson = currentLessonIndex === allLessons.length - 1;


  const NavigationButtons = () => (
      <div className="flex items-center justify-center gap-4 py-8 border-t border-gray-200 dark:border-gray-800 mt-8 bg-transparent">
          <Button variant="outline" size="lg" onClick={goToPreviousLesson} disabled={isFirstLesson || isTransitioning} className="rounded-xl shadow-sm hover:bg-[#3A3D45] transition-colors px-6 text-gray-400 dark:text-gray-400 border-gray-200 dark:border-gray-800 hover:text-gray-900 dark:text-gray-100 bg-transparent">
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous
          </Button>
          <Button variant="default" size="lg" onClick={goToNextLesson} disabled={isLastLesson || isTransitioning} className="rounded-xl shadow-sm px-6 bg-teal-500 text-gray-900 dark:text-gray-100 hover:bg-teal-600 transition-colors">
              Next <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
      </div>
  );

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!isEnrolled || !course) {
    return (
      <div className="flex h-screen flex-col lg:flex-row items-center justify-center bg-gray-50 dark:bg-gray-900 p-4 text-gray-900 dark:text-gray-100">
        <Card className="w-full max-w-md text-center border-destructive/20 bg-gray-200 dark:bg-gray-800 border-none text-gray-900 dark:text-gray-100">
          <CardContent className="pt-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold">Access Denied</h2>
            <p className="text-gray-400 dark:text-gray-400">
              Please enroll in this course to access the content.
            </p>
            <Button onClick={() => router.push("/courses")} className="bg-purple-600 hover:bg-purple-700 text-gray-900 dark:text-gray-100">
              Browse Courses
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans overflow-hidden">
      {/* Top Header */}
      <header className="flex h-[72px] items-center justify-between px-6 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-6">
          {/* Logo Placeholder */}
          <div className="flex -space-x-1">
            <div className="w-6 h-6 bg-red-500 rounded-sm transform rotate-45" />
            <div className="w-6 h-6 bg-yellow-500 rounded-sm transform rotate-45 -translate-y-2" />
            <div className="w-6 h-6 bg-blue-500 rounded-sm transform rotate-45 -translate-x-2" />
          </div>
          <Link href="/dashboard" className="flex items-center text-sm font-medium text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100 transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" /> Course Overview
          </Link>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-400 dark:text-gray-400 tracking-wider">
              {progressPercentage}% COMPLETE
            </span>
            <div className="w-32 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-400 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-gray-800 pl-6">
            <button className="text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100 transition-colors">
              <GraduationCap className="w-5 h-5" />
            </button>
            <button className="text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100 transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-[#1A1D24]"></span>
            </button>
            <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center border-2 border-gray-200 dark:border-gray-800 overflow-hidden">
               {(user as any)?.user_metadata?.avatar_url ? (
                   <img src={(user as any).user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                   <User className="w-4 h-4 text-gray-900 dark:text-gray-100" />
               )}
            </div>
            <button className="text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100">
               <ChevronDownIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout 2-Column */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* Left Content Area */}
        <div className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-gray-900 overflow-hidden">

          {/* Active Lesson Header */}
          <div className="px-10 pt-8 pb-6 flex items-start justify-between shrink-0">
            <div>
              <div className="flex items-center gap-3 mb-2">
                 <div className="w-10 h-10 bg-gray-200 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                    {activeLesson?.type === 'video' ? <PlayCircle className="w-5 h-5 text-teal-400" /> :
                     activeLesson?.type === 'article' ? <FileText className="w-5 h-5 text-purple-400" /> :
                     <ListChecks className="w-5 h-5 text-yellow-400" />}
                 </div>
                 <div>
                    <h2 className="text-sm font-medium text-gray-400 dark:text-gray-400">{course.title}</h2>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <span className="text-teal-400">{activeModule?.title.split('/')[0] || `Module`}</span>
                      <span className="text-gray-400 dark:text-gray-500">/</span>
                      {activeLesson?.title}
                    </h1>
                 </div>
              </div>
            </div>

          </div>

          {/* Media/Content Container */}
          <div className="px-10 flex-1 overflow-hidden flex flex-col">
            <div className={`w-full ${activeLesson?.type === 'video' ? 'aspect-video' : 'flex-1'} bg-white dark:bg-gray-950 rounded-xl overflow-hidden shadow-2xl shrink-0 flex items-center justify-center relative`}>
               {activeLesson?.type === "video" ? (
                  <VideoPlayer
                      url={activeLesson?.content_url || undefined}
                      title={activeLesson?.title}
                      onVideoEnd={goToNextLesson}
                  />
               ) : activeLesson?.type === "final_exam" ? (
                  <div className="w-full h-full overflow-auto bg-gray-50 dark:bg-gray-900 p-8">
                     <FinalExam courseId={courseId} onPassed={handleExamPassed} />
                     <NavigationButtons />
                  </div>
               ) : activeLesson?.type === "quiz" ? (
                  <div className="w-full h-full overflow-auto bg-gray-50 dark:bg-gray-900 p-8 flex flex-col items-center justify-center">
                     <div className="text-gray-400 dark:text-gray-400 mb-4">Quiz is available in the Tasks tab below.</div>
                     <Button onClick={() => setActiveTab('tasks')} className="bg-teal-500 hover:bg-teal-600 text-gray-900 dark:text-gray-100">Go to Tasks</Button>
                  </div>
               ) : activeLesson?.type === "assignment" ? (
                  <div className="w-full h-full overflow-auto bg-gray-50 dark:bg-gray-900 p-8 flex flex-col items-center justify-center">
                      <div className="text-gray-400 dark:text-gray-400 mb-4">Assignment is available in the Tasks tab below.</div>
                      <Button onClick={() => setActiveTab('tasks')} className="bg-teal-500 hover:bg-teal-600 text-gray-900 dark:text-gray-100">Go to Tasks</Button>
                  </div>
               ) : activeLesson?.type === "article" ? (
                  <div className="w-full h-full overflow-auto bg-gray-50 dark:bg-gray-900 p-8">
                       <div className="prose prose-invert max-w-none">
                           {activeLesson.pdf_url && (
                              <iframe src={activeLesson.pdf_url} className="w-full h-auto min-h-[500px] lg:h-[600px] border-0 mb-4 rounded-lg" title="PDF" />
                           )}
                           {activeLesson.content_url && (
                               <ReactMarkdown>{activeLesson.content_url}</ReactMarkdown>
                           )}
                           <div ref={articleEndRef} className="h-4 w-full" aria-hidden="true" />
                       </div>
                  </div>
               ) : null}

               {/* Custom Video Controls Placeholder Overlay (To match image strictly if not using default player) */}
               {activeLesson?.type === 'video' && (
                  <div className="absolute bottom-0 left-0 right-0 h-12 bg-gray-50 dark:bg-gray-900/90 backdrop-blur flex items-center px-4 gap-4 border-t border-gray-200 dark:border-gray-800 opacity-0 hover:opacity-100 transition-opacity">
                      {/* Assuming VideoPlayer handles its own controls, this is purely visual mapping if needed */}
                  </div>
               )}
            </div>

            {/* Bottom Tabs */}
            <div className="mt-8 flex-1 flex flex-col min-h-0">
               <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full w-full">
                  <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800">
                      <TabsList className="bg-transparent h-auto p-0 flex gap-8">
                        <TabsTrigger value="overview" className="text-lg font-bold text-gray-400 dark:text-gray-500 data-[state=active]:text-gray-900 dark:text-gray-100 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-white rounded-none pb-4 px-0 shadow-none">
                          Overview
                        </TabsTrigger>
                        <TabsTrigger value="chat" className="text-lg font-bold text-gray-400 dark:text-gray-500 data-[state=active]:text-gray-900 dark:text-gray-100 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-white rounded-none pb-4 px-0 shadow-none">
                          Live Chat
                        </TabsTrigger>
                        <TabsTrigger value="tasks" className="text-lg font-bold text-gray-400 dark:text-gray-500 data-[state=active]:text-gray-900 dark:text-gray-100 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-white rounded-none pb-4 px-0 shadow-none">
                          Tasks
                          {(currentLessonHasQuiz || activeLesson?.has_assignment) && (
                              <span className="ml-2 w-1.5 h-1.5 rounded-full bg-teal-400 inline-block mb-1" />
                          )}
                        </TabsTrigger>
                        <TabsTrigger value="workspace" className="text-lg font-bold text-gray-400 dark:text-gray-500 data-[state=active]:text-gray-900 dark:text-gray-100 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-white rounded-none pb-4 px-0 shadow-none">
                          Workspace
                        </TabsTrigger>
                        <TabsTrigger value="ai-grader" className="text-lg font-bold text-gray-400 dark:text-gray-500 data-[state=active]:text-gray-900 dark:text-gray-100 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-white rounded-none pb-4 px-0 shadow-none">
                          AI Tutor
                        </TabsTrigger>
                      </TabsList>
                      <div className="flex gap-2 pb-4">
                          <Button variant="ghost" size="sm" className="text-xs bg-gray-200 dark:bg-gray-800 hover:bg-[#3A3D45] text-gray-900 dark:text-gray-100 rounded-full px-4 h-8">ADD NOTE</Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100"><MoreHorizontal className="w-5 h-5"/></Button>
                      </div>
                  </div>

                  <div className="flex-1 overflow-auto mt-6 pb-10">
                      <TabsContent value="overview" className="m-0 h-full overflow-auto">
                          <div className="text-gray-400 dark:text-gray-400 leading-relaxed max-w-3xl">
                              {activeLesson?.type === 'article' && activeLesson.content_url ? (
                                   <div className="prose prose-invert max-w-none">
                                       <ReactMarkdown>{activeLesson.content_url}</ReactMarkdown>
                                   </div>
                              ) : (
                                  <p>In this lesson, we will cover the fundamentals of {activeLesson?.title}. Make sure to watch the full video and take notes. Complete any assigned tasks in the Tasks tab.</p>
                              )}
                          </div>
                          <NavigationButtons />
                      </TabsContent>

                      <TabsContent value="chat" className="m-0 h-auto min-h-[400px] lg:h-[500px]">
                         <div className="h-full bg-white dark:bg-gray-950 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800">
                            <LiveChat courseId={courseId} isInstructor={!!(user && course && user.id === course.instructor_id)} />
                         </div>
                      </TabsContent>

                      <TabsContent value="tasks" className="m-0 h-auto min-h-[400px] lg:h-[500px]">
                          <div className="h-full overflow-auto">
                            {currentLessonHasQuiz ? (
                                <TasksQuiz lessonId={activeLesson?.id || ''} courseId={courseId} />
                            ) : activeLesson?.has_assignment ? (
                                <AssignmentSubmission courseId={courseId} lessonId={activeLesson?.id || ''} lessonTitle={activeLesson?.title || ''} assignmentDescription={activeLesson?.assignment_description} />
                            ) : (
                                <div className="text-gray-400 dark:text-gray-500 text-center py-10">No tasks for this lesson.</div>
                            )}
                          </div>
                      </TabsContent>

                      <TabsContent value="workspace" className="m-0 h-auto min-h-[500px] lg:h-[600px] bg-white dark:bg-gray-950 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800">
                         <CodeWorkspace code={workspaceCode} setCode={setWorkspaceCode} selectedLanguage={selectedWorkspaceLanguage} onLanguageChange={handleWorkspaceLanguageChange} supportedLanguages={supportedLanguages} onTerminalChange={setTerminalOutput} />
                      </TabsContent>

                      <TabsContent value="ai-grader" className="m-0 h-auto min-h-[500px] lg:h-[600px] bg-white dark:bg-gray-950 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800">
                         <ClassroomAI terminalOutput={terminalOutput} language={selectedWorkspaceLanguage.language} challengeGoal={activeLesson?.title} />
                      </TabsContent>
                  </div>
               </Tabs>
            </div>
          </div>
        </div>

        {/* Right Sidebar (Curriculum) */}
        <div className="w-full lg:w-80 xl:w-96 bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 flex flex-col shrink-0 z-10">
            {/* Sidebar Tools */}
            <div className="flex justify-end gap-3 p-6 pb-2">
                <button className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 hover:bg-[#3A3D45] flex items-center justify-center text-gray-400 dark:text-gray-400 transition-colors">
                    <Calendar className="w-4 h-4" />
                </button>
                <button className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 hover:bg-[#3A3D45] flex items-center justify-center text-gray-400 dark:text-gray-400 transition-colors">
                    <Share2 className="w-4 h-4" />
                </button>
                <button className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 hover:bg-[#3A3D45] flex items-center justify-center text-gray-400 dark:text-gray-400 transition-colors">
                    <Search className="w-4 h-4" />
                </button>
            </div>

            <ScrollArea className="flex-1 px-6 pb-6">
                <div className="space-y-4 mt-4">
                   {course.modules.map((module, mIndex) => {
                       const isModuleActive = activeModule?.id === module.id;

                       return (
                       <div key={module.id} className="rounded-xl overflow-hidden bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-gray-800">
                           {/* Module Header */}
                           <div className="px-5 py-4 flex items-center gap-4 bg-gray-200 dark:bg-gray-800/50">
                               <div className="w-8 h-8 rounded-full bg-white text-gray-900 dark:text-gray-900 flex items-center justify-center font-bold text-sm shrink-0">
                                   {mIndex + 1}
                               </div>
                               <h3 className="font-bold text-gray-900 dark:text-gray-100 tracking-wide uppercase text-sm">{module.title}</h3>
                           </div>

                           {/* Lesson List */}
                           <div className="py-2">
                               {module.lessons.map((lesson) => {
                                   const isActive = activeLesson?.id === lesson.id;
                                   const isCompleted = completedLessons.has(lesson.id);

                                   return (
                                   <div
                                      key={lesson.id}
                                      onClick={() => handleLessonChange(lesson, module)}
                                      className={`relative px-5 py-3 pr-4 flex items-start gap-4 cursor-pointer hover:bg-gray-200 dark:bg-gray-800/50 transition-colors ${isActive ? 'bg-gray-200 dark:bg-gray-800/30' : ''}`}
                                   >
                                       {isActive && (
                                           <div className="absolute left-0 top-0 bottom-0 w-1 bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.5)]" />
                                       )}

                                       <div className="pt-1 shrink-0 w-5 flex justify-center">
                                          {isActive ? (
                                              <PlayCircle className="w-4 h-4 text-teal-400" />
                                          ) : isCompleted ? (
                                              <div className="w-4 h-4 rounded-full bg-[#FF7A59] flex items-center justify-center">
                                                  <CheckCircle2 className="w-3 h-3 text-gray-900 dark:text-gray-100" />
                                              </div>
                                          ) : (
                                              <div className="w-4 h-4 rounded-full border border-gray-600" />
                                          )}
                                       </div>

                                       <div className="flex-1 min-w-0">
                                           <p className={`text-sm font-medium ${isActive ? 'text-teal-400' : isCompleted ? 'text-gray-400 dark:text-gray-400 line-through decoration-gray-600' : 'text-gray-600 dark:text-gray-300'}`}>
                                               {lesson.title}
                                           </p>
                                       </div>

                                       <div className="shrink-0 text-xs font-medium text-gray-400 dark:text-gray-500 mt-0.5">
                                           {lesson.duration ? `${lesson.duration}M` : ''}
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
