"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase" // استيراد Supabase
import { CheckCircle2, Circle, AlertCircle, Loader2 } from "lucide-react" // إضافة أيقونة التحميل
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast" // لإظهار رسائل الخطأ

// واجهة لبيانات الاختبار
interface QuizData {
  question: string
  options: { id: string; text: string }[]
  correct: string
}

// قائمة المهام (يمكن تعديلها لاحقًا لتكون ديناميكية)
const tasks = [
  { id: 1, title: "Complete the pre-class quiz", completed: true },
  { id: 2, title: "Watch the DOM Manipulation video", completed: true },
  { id: 3, title: "Complete the code exercise", completed: false },
  { id: 4, title: "Submit your assignment", completed: false },
]

// سيستقبل المكون الآن `lessonId` لجلب الاختبار المناسب
export function TasksQuiz({ lessonId }: { lessonId: string }) {
  const [quizData, setQuizData] = useState<QuizData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [selectedAnswer, setSelectedAnswer] = useState("")
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const { toast } = useToast()

  // Hook لجلب بيانات الاختبار من قاعدة البيانات عند تحميل المكون
  useEffect(() => {
    const fetchQuiz = async () => {
      if (!lessonId) {
        setError("Lesson ID is not provided.")
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const { data, error: dbError } = await supabase
          .from('lessons')
          .select('quiz_question, quiz_options, quiz_correct_answer')
          .eq('id', lessonId)
          .single()

        if (dbError) throw dbError

        // التحقق من وجود بيانات الاختبار في الدرس
        if (data && data.quiz_question && data.quiz_options && data.quiz_correct_answer) {
          setQuizData({
            question: data.quiz_question,
            options: data.quiz_options,
            correct: data.quiz_correct_answer,
          })
        } else {
          setQuizData(null) // لا يوجد اختبار لهذا الدرس
        }
      } catch (err: any) {
        setError("Failed to load quiz data.")
        toast({
          variant: "destructive",
          title: "Error loading quiz",
          description: err.message,
        })
      } finally {
        setLoading(false)
      }
    }

    fetchQuiz()
  }, [lessonId, toast])

  const isCorrect = selectedAnswer === quizData?.correct

  // عرض مؤشر التحميل
  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  // عرض رسالة خطأ
  if (error) {
    return (
      <Card className="m-4">
        <CardContent className="p-6">
          <p className="text-center text-destructive">{error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6 p-4">
      {/* Task checklist */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Lesson Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center gap-3">
                {task.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
                <span
                  className={`text-sm ${task.completed ? "text-muted-foreground line-through" : "text-foreground"}`}
                >
                  {task.title}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pre-class quiz - يتم عرضه فقط في حال وجود بيانات */}
      {quizData ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Pre-Class Quiz</CardTitle>
              <Badge variant={quizSubmitted && isCorrect ? "default" : "secondary"}>
                {quizSubmitted ? (isCorrect ? "Passed" : "Try Again") : "Required"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-foreground">{quizData.question}</p>
            <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer} disabled={quizSubmitted && isCorrect}>
              {quizData.options.map((option) => (
                <div
                  key={option.id}
                  className={`flex items-center space-x-3 rounded-lg border p-3 transition-colors ${
                    quizSubmitted
                      ? option.id === quizData.correct
                        ? "border-green-500 bg-green-500/10"
                        : selectedAnswer === option.id
                          ? "border-destructive bg-destructive/10"
                          : "border-border"
                      : selectedAnswer === option.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:bg-secondary"
                  }`}
                >
                  <RadioGroupItem value={option.id} id={option.id} />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer text-sm">
                    {option.text}
                  </Label>
                </div>
              ))}
            </RadioGroup>

            {quizSubmitted && !isCorrect && (
              <div className="mt-4 flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span>Incorrect answer. Try again!</span>
              </div>
            )}

            <Button
              className="mt-4 w-full"
              onClick={() => setQuizSubmitted(true)}
              disabled={!selectedAnswer || (quizSubmitted && isCorrect)}
            >
              {quizSubmitted && isCorrect ? "Quiz Completed" : "Submit Answer"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-muted-foreground">No quiz available for this lesson.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
