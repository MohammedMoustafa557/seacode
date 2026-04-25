"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/supabase"; // تأكد إن المسار صح
import { useAuth } from "@/contexts/auth-context"; // تأكد إن المسار صح
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  CheckCircle,
  Hourglass,
  Loader2,
  UploadCloud,
  Banknote,
  XCircle,
  ArrowRight,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface Track {
  id: string;
  title: string;
  description: string | null;
  course_count: number;
  courses_preview: string[] | null;
  enrollment_status: string | null;
  original_price?: number;
  discounted_price?: number;
}

export function TrackCard({ track }: { track: Track }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isEnrolling, setIsEnrolling] = useState(false); // لو حبيت تستخدمه مستقبلاً
  const [enrollmentStatus, setEnrollmentStatus] = useState(
      track.enrollment_status
  );

  // Payment dialog states
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEnrollClick = () => {
    if (!user) {
      toast({
        title: "تسجيل الدخول مطلوب",
        description: "يرجى تسجيل الدخول للاشتراك في المسار.",
        variant: "destructive",
      });
      return;
    }
    // تصفير البيانات عند فتح النافذة
    setTransactionId("");
    setSenderNumber("");
    setReceiptFile(null);
    setIsPaymentOpen(true);
  };

  const handlePaymentSubmit = async () => {
    if (!user) return;

    // التحقق من البيانات الأساسية
    if (!transactionId || !senderNumber) {
      toast({
        title: "بيانات ناقصة",
        description: "يرجى إدخال تفاصيل التحويل (رقم المرسل ورقم العملية).",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      let receiptUrl: string | null = null;

      // 1. رفع الإيصال لو موجود
      if (receiptFile) {
        const fileExt = receiptFile.name.split(".").pop();
        const fileName = `tracks/${user.id}/${Date.now()}.${fileExt}`;

        // تأكد إنك عملت Bucket اسمه 'receipts' في Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from("receipts")
            .upload(fileName, receiptFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
            .from("receipts")
            .getPublicUrl(fileName);

        receiptUrl = publicUrl;
      }

      // 2. تسجيل الطلب في قاعدة البيانات
      // ✅ هنا التعديل: بنبعت لجدول track_enrollments
      const { error } = await supabase.from("track_enrollments").insert({
        user_id: user.id,
        track_id: track.id,
        status: "pending_approval", // الحالة اللي الأدمن هيشوفها
        transaction_id: transactionId,
        sender_number: senderNumber,
        receipt_url: receiptUrl,
        payment_method: "Manual",
      });

      if (error) {
        // لو الخطأ تكرار (اليوزر بعت طلب لنفس التراك قبل كده)
        if (error.code === "23505") {
          throw new Error("لقد قمت بإرسال طلب لهذا المسار بالفعل.");
        }
        throw error;
      }

      // 3. تحديث الواجهة
      setEnrollmentStatus("pending_approval");
      setIsPaymentOpen(false);
      toast({
        title: "تم إرسال الطلب!",
        description: "جاري مراجعة طلبك من قبل الإدارة.",
        className: "bg-green-500 text-white", // تجميل التوست
      });

    } catch (err: any) {
      console.error(err);
      toast({
        title: "فشل الإرسال",
        description: err.message || "حدث خطأ غير متوقع.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderEnrollmentButton = () => {
    if (enrollmentStatus === "approved" || enrollmentStatus === "active") {
      return (
          <Button asChild className="w-full bg-green-600 hover:bg-green-700">
            <Link href="/roadmap">
              ابدأ التعلم <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
      );
    }
    if (enrollmentStatus === "pending_approval" || enrollmentStatus === "pending") {
      return (
          <Button disabled variant="outline" className="w-full cursor-not-allowed opacity-80">
            <Hourglass className="mr-2 h-4 w-4 animate-pulse text-yellow-500" />
            قيد المراجعة
          </Button>
      );
    }
    if (enrollmentStatus === "rejected") {
      return (
          <Button
              onClick={handleEnrollClick}
              variant="destructive"
              className="w-full"
          >
            <XCircle className="mr-2 h-4 w-4" /> تم الرفض (حاول مجدداً)
          </Button>
      );
    }
    // الحالة الافتراضية (لم يشترك بعد)
    return (
        <Button
            onClick={handleEnrollClick}
            disabled={isEnrolling}
            className="w-full"
        >
          {isEnrolling ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
              <Banknote className="mr-2 h-4 w-4" />
          )}
          اشترك الآن
        </Button>
    );
  };

  return (
      <>
        <Card className="flex h-full flex-col overflow-hidden transition-all hover:border-primary/50 hover:shadow-md">
          <CardHeader>
            <CardTitle className="text-xl line-clamp-1">{track.title}</CardTitle>
            <CardDescription className="line-clamp-2 h-10">
              {track.description || "مسار تعليمي شامل لاحتراف المهارات."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow space-y-4">

            {/* تفاصيل الكورسات */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="mb-2 flex items-center text-sm font-semibold text-primary">
                <BookOpen className="mr-2 h-4 w-4" />
                <span>
                {track.course_count}{" "}
                  {track.course_count === 1 ? "دورة تدريبية" : "دورات تدريبية"}
              </span>
              </div>
              <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                {track.courses_preview?.map((c, i) => (
                    <li key={i} className="line-clamp-1">{c}</li>
                ))}
                {track.course_count > 3 && (
                    <li className="list-none pt-1 font-medium text-primary/80">
                      +{track.course_count - 3} دورات أخرى...
                    </li>
                )}
              </ul>
            </div>

          </CardContent>

          <CardFooter className="flex-col items-stretch gap-4 border-t bg-muted/20 pt-4">
            {/* السعر */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">سعر المسار</span>
              <div className="text-right">
                {track.original_price && track.original_price > (track.discounted_price || 0) && (
                    <span className="mr-2 text-sm text-muted-foreground line-through decoration-red-500/50">
                    ${track.original_price.toFixed(2)}
                    </span>
                )}
                <span className="text-xl font-bold text-primary">
                ${track.discounted_price?.toFixed(2) || "0.00"}
                </span>
              </div>
            </div>

            {renderEnrollmentButton()}
          </CardFooter>
        </Card>

        {/* Payment Dialog */}
        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>إتمام الاشتراك في المسار</DialogTitle>
              <DialogDescription asChild>
                <div className="text-sm text-muted-foreground">
                  لتفعيل اشتراكك، يرجى تحويل المبلغ الموضح وإرفاق تفاصيل العملية.
                  <div className="my-4 rounded-xl bg-primary/10 p-4 text-center">
                    <span className="block text-xs text-muted-foreground mb-1">المبلغ المطلوب دفعه</span>
                    <span className="text-3xl font-bold text-primary">
                    ${track.discounted_price?.toFixed(2) || "0.00"}
                  </span>
                  </div>
                </div>
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sender">رقم المحفظة/المرسل</Label>
                  <Input
                      id="sender"
                      placeholder="01xxxxxxxxx"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="txId">رقم العملية (ID)</Label>
                  <Input
                      id="txId"
                      placeholder="Ex: 5412..."
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="receipt">صورة الإيصال (اختياري)</Label>
                <label
                    htmlFor="receipt-upload"
                    className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                        receiptFile ? "border-green-500 bg-green-500/5" : "border-muted-foreground/25 hover:bg-muted/50"
                    } h-32`}
                >
                  <div className="flex flex-col items-center justify-center pb-6 pt-5">
                    {receiptFile ? (
                        <>
                          <CheckCircle className="mb-2 h-8 w-8 text-green-500" />
                          <p className="text-sm font-medium text-green-600">{receiptFile.name}</p>
                          <p className="text-xs text-muted-foreground">اضغط للتغيير</p>
                        </>
                    ) : (
                        <>
                          <UploadCloud className="mb-2 h-8 w-8 text-muted-foreground" />
                          <p className="mb-1 text-sm text-muted-foreground">
                            اضغط لرفع الصورة
                          </p>
                          <p className="text-xs text-muted-foreground">
                            PNG, JPG or JPEG
                          </p>
                        </>
                    )}
                  </div>
                  <input
                      id="receipt-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                          e.target.files && setReceiptFile(e.target.files[0])
                      }
                  />
                </label>
              </div>
            </div>

            <DialogFooter>
              <Button
                  className="w-full"
                  onClick={handlePaymentSubmit}
                  disabled={isSubmitting}
              >
                {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      جاري الإرسال...
                    </>
                ) : (
                    "تأكيد الدفع وإرسال الطلب"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
  );
}