"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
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
  const [isEnrolling, setIsEnrolling] = useState(false);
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
        title: "Login Required",
        description: "Please login to enroll.",
        variant: "destructive",
      });
      return;
    }
    setTransactionId("");
    setSenderNumber("");
    setReceiptFile(null);
    setIsPaymentOpen(true);
  };

  const handlePaymentSubmit = async () => {
    if (!user) return;
    if (!transactionId || !senderNumber) {
      toast({
        title: "Missing Data",
        description: "Please enter transaction details.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      let receiptUrl: string | null = null;
      if (receiptFile) {
        const ext = receiptFile.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("receipts")
          .upload(fileName, receiptFile);
        if (!uploadError) {
          const {
            data: { publicUrl },
          } = supabase.storage.from("receipts").getPublicUrl(fileName);
          receiptUrl = publicUrl;
        }
      }

      // Insert enrollment request.
      const { error } = await supabase.from("enrollments").insert({
        user_id: user.id,
        track_id: track.id,
        course_id: null,
        status: "pending_approval",
        transaction_id: transactionId,
        sender_number: senderNumber,
        receipt_url: receiptUrl,
        payment_method: "Manual",
      });

      if (error && error.code !== "23505") {
        throw error;
      }

      setEnrollmentStatus("pending_approval");
      setIsPaymentOpen(false);
      toast({
        title: "Request Submitted!",
        description: "Your enrollment is under review.",
      });
    } catch (err: any) {
      toast({
        title: "Submission Failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderEnrollmentButton = () => {
    if (enrollmentStatus === "active") {
      return (
        <Button asChild className="w-full">
          <Link href={`/tracks/${track.id}`}>
            عرض المسار <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      );
    }
    if (enrollmentStatus === "pending_approval") {
      return (
        <Button disabled variant="outline" className="w-full">
          <Hourglass className="mr-2 h-4 w-4" /> بانتظار الموافقة
        </Button>
      );
    }
    if (enrollmentStatus === "dropped") {
      return (
        <Button
          onClick={handleEnrollClick}
          variant="destructive"
          className="w-full"
        >
          <XCircle className="mr-2 h-4 w-4" /> تم الرفض، حاول مجدداً
        </Button>
      );
    }
    return (
      <Button
        onClick={handleEnrollClick}
        disabled={isEnrolling}
        className="w-full"
      >
        {isEnrolling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        الاشتراك في المسار
      </Button>
    );
  };

  return (
    <>
      <Card className="flex h-full flex-col">
        <CardHeader>
          <CardTitle className="text-xl">{track.title}</CardTitle>
          <CardDescription className="h-12 overflow-hidden text-ellipsis">
            {track.description ||
              "A comprehensive learning path to master new skills."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
          <div className="space-y-3">
            <div className="flex items-center text-sm font-semibold text-muted-foreground">
              <BookOpen className="mr-2 h-4 w-4" />
              <span>
                {track.course_count}{" "}
                {track.course_count === 1 ? "دورة" : "دورات"}
              </span>
            </div>
            <div className="space-y-1 pl-6 text-sm text-muted-foreground">
              {track.courses_preview?.map((c, i) => (
                <p key={i} className="truncate">
                  - {c}
                </p>
              ))}
              {track.course_count > 4 && (
                <p className="font-medium">
                  ... و {track.course_count - 4} المزيد.
                </p>
              )}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-4">
          <div className="text-right">
            <span className="mr-2 text-lg font-medium text-muted-foreground line-through">
              ${track.original_price?.toFixed(2) || "0.00"}
            </span>
            <span className="text-2xl font-bold text-primary">
              ${track.discounted_price?.toFixed(2) || "0.00"}
            </span>
          </div>
          {renderEnrollmentButton()}
        </CardFooter>
      </Card>

      {/* Payment Dialog */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Complete Your Enrollment</DialogTitle>
            
            {/* ✅ التعديل هنا: استخدمنا asChild وحولنا المحتوى لـ div */}
            <DialogDescription asChild>
              <div className="text-sm text-muted-foreground">
                To activate the track, transfer the discounted price.
                <div className="my-2 text-center text-2xl font-bold">
                  <span className="mr-2 text-lg text-muted-foreground line-through">
                    ${track.original_price?.toFixed(2) || "0.00"}
                  </span>
                  <span className="text-primary">
                    ${track.discounted_price?.toFixed(2) || "0.00"}
                  </span>
                </div>
              </div>
            </DialogDescription>

          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="sender">Sender Number</Label>
              <Input
                id="sender"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="txId">Transaction ID</Label>
              <Input
                id="txId"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="receipt">Receipt (Optional)</Label>
              <div className="flex items-center justify-center w-full">
                <label
                  htmlFor="receipt-upload"
                  className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-secondary/50"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <UploadCloud className="w-6 h-6 mb-2 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      {receiptFile ? receiptFile.name : "Click to upload"}
                    </p>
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
          </div>
          <DialogFooter>
            <Button
              className="w-full h-11 text-base"
              onClick={handlePaymentSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                  Submitting...
                </>
              ) : (
                <>
                  <Banknote className="mr-2 h-4 w-4" /> Confirm Payment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}