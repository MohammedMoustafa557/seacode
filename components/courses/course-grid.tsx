"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Clock, Users, Play, CheckCircle2, Loader2, Lock, UploadCloud, Banknote, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CourseGridProps {
  searchQuery?: string
  selectedLevel?: string
}

export function CourseGrid({ searchQuery = "", selectedLevel = "all" }: CourseGridProps) {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  const [courses, setCourses] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Payment States
  const [selectedCourse, setSelectedCourse] = useState<any>(null)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [transactionId, setTransactionId] = useState("")
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [senderNumber, setSenderNumber] = useState("")

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        let query = supabase.from('courses').select('*').eq('status', 'published')
        if (selectedLevel && selectedLevel !== 'all') query = query.eq('level', selectedLevel)

        const { data: coursesData } = await query
        const mappedCourses = coursesData?.map(c => ({
            ...c, thumbnail: c.thumbnail_url, discountPrice: c.discount_price,
            totalStudents: c.total_students, duration: "10h 30m"
        })).filter(course => 
            course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            course.description?.toLowerCase().includes(searchQuery.toLowerCase())
        ) || []
        setCourses(mappedCourses)

        if (user) {
          const { data: enrollData } = await supabase.from('enrollments').select('*').eq('user_id', user.id)
          const mappedEnrollments = enrollData?.map(e => ({
             courseId: e.course_id, status: e.status, progress: e.progress
          })) || []
          setEnrollments(mappedEnrollments)
        }
      } catch (error) { console.error("Error:", error) } finally { setLoading(false) }
    }
    fetchData()
  }, [searchQuery, selectedLevel, user])

  const getEnrollment = (id: string) => enrollments.find((e) => e.courseId === id)

  const handleEnrollClick = (course: any) => {
    if (!user) {
        toast({ title: "Login Required", description: "Please login to enroll.", variant: "destructive" })
        router.push("/login")
        return
    }
    setSelectedCourse(course)
    setTransactionId("")
    setSenderNumber("")
    setReceiptFile(null)
    setIsPaymentOpen(true)
  }

  const handleManualPayment = async () => {
    if (!user || !selectedCourse) return
    if (!transactionId || !senderNumber) {
        toast({ variant: "destructive", title: "Missing Data", description: "Please enter transaction details." })
        return
    }
    
    setIsSubmitting(true)

    try {
      let receiptUrl = null
      if (receiptFile) {
        const fileExt = receiptFile.name.split('.').pop()
        const fileName = `${user.id}/${Date.now()}.${fileExt}`
        const { error: uploadError } = await supabase.storage.from('receipts').upload(fileName, receiptFile)
        if (!uploadError) {
            const { data: { publicUrl } } = supabase.storage.from('receipts').getPublicUrl(fileName)
            receiptUrl = publicUrl
        }
      }

      // --- التعديل هنا: استخدام upsert بدلاً من insert ---
      // عشان لو الطالب كان "مرفوض" وحاول يقدم تاني، نحدث السجل القديم بدل ما نعمل إيرور
      const { error } = await supabase.from('enrollments').upsert([{
          user_id: user.id,
          course_id: selectedCourse.id,
          status: 'pending', // نرجعها بيندينج تاني عشان تتراجع
          progress: 0,
          started_at: new Date().toISOString(),
          transaction_id: transactionId,
          receipt_url: receiptUrl,
          payment_method: `Manual (${senderNumber})`
      }], { onConflict: 'user_id, course_id' }) // المفتاح اللي بيحدد التكرار
      
      if (error) throw error
      
      // تحديث الواجهة: بنشيل القديم ونحط الجديد
      setEnrollments(prev => [
          ...prev.filter(e => e.courseId !== selectedCourse.id), 
          { courseId: selectedCourse.id, status: 'pending', progress: 0 }
      ])
      
      setIsPaymentOpen(false)
      toast({ title: "Request Submitted! ⏳", description: "Your enrollment is under review again." })
      
    } catch (error: any) {
        toast({ title: "Submission Failed", description: error.message, variant: "destructive" })
    } finally {
        setIsSubmitting(false)
    }
  }

  if (loading) return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}</div>

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => {
          const enrollment = getEnrollment(course.id)
          
          // --- منطق الحالة الذكي ---
          const isPending = enrollment?.status === 'pending'
          const isRejected = enrollment?.status === 'dropped' // حالة الرفض
          const isActive = enrollment?.status === 'active' || enrollment?.status === 'completed'
          const isEnrolled = !!enrollment // هل يوجد سجل أصلاً؟

          return (
            <Card key={course.id} className="group overflow-hidden border-border/50 bg-card/50 transition-all hover:border-primary/50 hover:shadow-lg">
              <div className="relative aspect-video overflow-hidden">
                <img src={course.thumbnail || "/placeholder-course.jpg"} alt={course.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                
                {enrollment?.status === "completed" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/80"><CheckCircle2 className="h-12 w-12 text-green-500" /></div>
                )}
                
                {/* شارة الانتظار */}
                {isPending && (
                   <div className="absolute inset-0 flex items-center justify-center bg-background/90 flex-col z-10 backdrop-blur-sm">
                      <Lock className="h-10 w-10 text-yellow-500 mb-2 animate-bounce" />
                      <span className="text-sm font-bold text-yellow-600 bg-yellow-100 px-3 py-1 rounded-full border border-yellow-200 shadow-sm">Pending Approval</span>
                   </div>
                )}

                {/* شارة الرفض (جديدة) */}
                {isRejected && (
                   <div className="absolute inset-0 flex items-center justify-center bg-background/90 flex-col z-10 backdrop-blur-sm">
                      <XCircle className="h-10 w-10 text-red-500 mb-2" />
                      <span className="text-sm font-bold text-red-600 bg-red-100 px-3 py-1 rounded-full border border-red-200 shadow-sm">Application Rejected</span>
                   </div>
                )}

                <Badge className="absolute right-2 top-2">{course.level || "Beginner"}</Badge>
              </div>

              <CardContent className="p-4">
                <h3 className="font-semibold text-foreground group-hover:text-primary line-clamp-1">{course.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground h-10">{course.description}</p>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{course.duration}</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{course.totalStudents || 0}</span>
                </div>
                {isActive && enrollment.progress > 0 && (
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-xs"><span>Progress</span><span>{enrollment.progress}%</span></div>
                    <Progress value={enrollment.progress} className="h-1.5" />
                  </div>
                )}
              </CardContent>

              <CardFooter className="border-t border-border/50 p-4">
                {/* التحكم في الزر بناءً على الحالة */}
                {isActive ? (
                  <Button asChild className="w-full" variant={enrollment.status === "completed" ? "secondary" : "default"}>
                    <Link href={`/classroom/${course.id}`}><Play className="mr-2 h-4 w-4" /> Continue Learning</Link>
                  </Button>
                ) : isPending ? (
                  <Button className="w-full" disabled variant="secondary">
                    <Lock className="mr-2 h-4 w-4" /> Awaiting Activation
                  </Button>
                ) : isRejected ? (
                  <Button className="w-full" variant="destructive" onClick={() => handleEnrollClick(course)}>
                    Try Again (Rejected)
                  </Button>
                ) : (
                  <Button className="w-full" onClick={() => handleEnrollClick(course)}>
                    Enroll Now - ${course.discountPrice || course.price}
                  </Button>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </div>

      {/* نفس نافذة الدفع السابقة بالظبط... */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Complete Your Enrollment</DialogTitle>
            <DialogDescription>Transfer <strong>${selectedCourse?.discountPrice || selectedCourse?.price}</strong> to activate.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="rounded-lg border bg-secondary/20 p-4 space-y-3">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-xs">VF</div>
                    <div><p className="text-sm font-medium">Vodafone Cash / InstaPay</p><p className="text-lg font-bold font-mono tracking-wider">010 90941104</p></div>
                </div>
                <div className="text-xs text-muted-foreground border-t pt-2 mt-2">* Please send the exact amount.</div>
            </div>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label htmlFor="sender">Sender Number</Label><Input id="sender" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} /></div>
                    <div className="space-y-2"><Label htmlFor="txId">Transaction ID *</Label><Input id="txId" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} /></div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="receipt">Receipt (Optional)</Label>
                    <div className="flex items-center justify-center w-full">
                        <label htmlFor="receipt-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-secondary/50">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6"><UploadCloud className="w-6 h-6 mb-2 text-muted-foreground" /><p className="text-xs text-muted-foreground">{receiptFile ? receiptFile.name : "Click to upload"}</p></div>
                            <input id="receipt-upload" type="file" accept="image/*" className="hidden" onChange={(e) => { if(e.target.files?.[0]) setReceiptFile(e.target.files[0]) }} />
                        </label>
                    </div>
                </div>
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full h-11 text-base" onClick={handleManualPayment} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...</> : <><Banknote className="mr-2 h-4 w-4" /> Confirm Payment</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}