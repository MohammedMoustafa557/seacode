"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Loader2, Banknote, UploadCloud, Lock, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase" // تأكد من مسار الـ Client Client

interface CourseActionProps {
    course: any
    userId?: string
}

export function CourseAction({ course, userId }: CourseActionProps) {
    const { toast } = useToast()
    const [isPaymentOpen, setIsPaymentOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [transactionId, setTransactionId] = useState("")
    const [senderNumber, setSenderNumber] = useState("")

    // دالة الدفع (نفس المنطق الموجود في CourseGrid)
    const handleEnroll = async () => {
        if (!userId) {
            toast({ variant: "destructive", title: "Login Required", description: "Please login to enroll." })
            return
        }

        setIsSubmitting(true)
        try {
            const { error } = await supabase.from('enrollments').upsert([{
                user_id: userId,
                course_id: course.id,
                status: 'pending',
                progress: 0,
                started_at: new Date().toISOString(),
                transaction_id: transactionId,
                payment_method: `Manual (${senderNumber})`
            }], { onConflict: 'user_id, course_id' })

            if (error) throw error

            setIsPaymentOpen(false)
            toast({ title: "Request Submitted! ⏳", description: "Wait for admin approval." })
            // ممكن تعمل reload للصفحة عشان الحالة تتحدث
            window.location.reload()

        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <>
            <Card className="border-border/50 bg-card/50 sticky top-24">
                <CardHeader>
                    <CardTitle>Subscribe Now</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* عرض السعر */}
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold">${course.discount_price || course.price}</span>
                        {course.discount_price && (
                            <span className="text-sm text-muted-foreground line-through">${course.price}</span>
                        )}
                    </div>

                    {/* زر الاشتراك */}
                    <Button className="w-full h-12 text-lg" onClick={() => setIsPaymentOpen(true)}>
                        Enroll Now
                    </Button>

                    <p className="text-xs text-center text-muted-foreground">
                        Get full access to all lessons and certificate.
                    </p>

                    <div className="space-y-2 pt-4 border-t">
                        <div className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-500" /> Full Lifetime Access
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-500" /> Certificate of Completion
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-500" /> Premium Support
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* نافذة الدفع */}
            <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Enroll in {course.title}</DialogTitle>
                        <DialogDescription>Transfer <strong>${course.discount_price || course.price}</strong> via Vodafone Cash.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="p-3 bg-secondary/30 rounded-lg text-center border border-dashed border-primary/30">
                            <p className="text-sm font-medium">Vodafone Cash</p>
                            <p className="text-xl font-bold tracking-widest text-primary">010 90941104</p>
                        </div>
                        <div className="space-y-2">
                            <Label>Sender Number</Label>
                            <Input value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} placeholder="010 xxxx xxxx" />
                        </div>
                        <div className="space-y-2">
                            <Label>Transaction ID</Label>
                            <Input value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder="Enter transaction ID" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleEnroll} disabled={isSubmitting} className="w-full">
                            {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : "Confirm Payment"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}