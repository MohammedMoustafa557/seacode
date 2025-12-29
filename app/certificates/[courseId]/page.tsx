"use client";

import { useEffect, useState, use } from "react"; // 1. ضيف use هنا
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Printer, Download, ArrowLeft, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface CertificateData {
    studentName: string;
    courseTitle: string;
    completionDate: string;
    score: number;
    certificateId: string;
}

// 2. تحديث تعريف الـ Type ليكون Promise
export default function CertificatePage({ params }: { params: Promise<{ courseId: string }> }) {
    // 3. فك الـ Promise باستخدام use
    const { courseId } = use(params);

    const { user } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<CertificateData | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCertificate = async () => {
            if (!user) return;

            try {
                // 1. التحقق من أن الطالب اجتاز الامتحان
                const { data: submission, error: subError } = await supabase
                    .from("exam_submissions")
                    .select("*, courses(title)")
                    .eq("user_id", user.id)
                    .eq("course_id", courseId) // استخدمنا المتغير المفكوك هنا
                    .eq("passed", true)
                    .single();

                if (subError || !submission) {
                    setError("Certificate not found or exam not passed yet.");
                    setLoading(false);
                    return;
                }

                // 2. جلب بيانات الطالب
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("full_name")
                    .eq("id", user.id)
                    .single();

                setData({
                    studentName: profile?.full_name || user.email?.split("@")[0] || "Student",
                    // @ts-ignore
                    courseTitle: submission.courses?.title || "Unknown Course",
                    completionDate: new Date(submission.created_at).toLocaleDateString("en-US", {
                        year: 'numeric', month: 'long', day: 'numeric'
                    }),
                    score: submission.score,
                    certificateId: submission.id.split("-")[0].toUpperCase()
                });

            } catch (err) {
                console.error(err);
                setError("An error occurred while generating the certificate.");
            } finally {
                setLoading(false);
            }
        };

        fetchCertificate();
    }, [user, courseId]); // استخدمنا courseId في الـ dependencies

    const handlePrint = () => {
        window.print();
    };

    if (loading) return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>;

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-screen gap-4">
                <ShieldCheck className="w-16 h-16 text-muted-foreground" />
                <h1 className="text-2xl font-bold">Access Denied</h1>
                <p className="text-muted-foreground">{error}</p>
                <Button asChild variant="outline">
                    <Link href={`/classroom/${courseId}`}>Return to Course</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10 print:bg-white print:p-0">

            {/* أزرار التحكم - تختفي عند الطباعة */}
            <div className="w-full max-w-4xl flex justify-between mb-6 px-4 print:hidden">
                <Button variant="outline" asChild>
                    <Link href="/dashboard"><ArrowLeft className="mr-2 w-4 h-4" /> Dashboard</Link>
                </Button>
                <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Printer className="mr-2 w-4 h-4" /> Print / Download PDF
                </Button>
            </div>

            {/* جسم الشهادة */}
            <Card className="w-full max-w-4xl bg-white text-center shadow-xl border-8 border-double border-gray-200 print:shadow-none print:border-4 print:w-full print:h-screen print:flex print:flex-col print:justify-center">
                <CardContent className="p-12 md:p-20 space-y-8 relative overflow-hidden">

                    {/* خلفية مائية خفيفة */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                        <AwardIcon className="w-96 h-96" />
                    </div>

                    {/* المحتوى */}
                    <div className="relative z-10 space-y-8">
                        <div className="space-y-2">
                            <h1 className="text-4xl md:text-5xl font-serif font-bold text-gray-800 tracking-wide uppercase">
                                Certificate of Completion
                            </h1>
                            <p className="text-muted-foreground text-sm uppercase tracking-widest">
                                This is to certify that
                            </p>
                        </div>

                        <div className="py-4 border-b-2 border-gray-300 w-3/4 mx-auto">
                            <h2 className="text-3xl md:text-4xl font-serif font-bold text-blue-900 italic">
                                {data?.studentName}
                            </h2>
                        </div>

                        <div className="space-y-2">
                            <p className="text-muted-foreground text-lg">
                                Has successfully completed the course
                            </p>
                            <h3 className="text-2xl md:text-3xl font-bold text-gray-800">
                                {data?.courseTitle}
                            </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mt-12 pt-12">
                            <div className="text-center space-y-2">
                                <p className="font-serif text-lg font-bold border-t border-gray-400 pt-2 w-32 mx-auto">
                                    {data?.completionDate}
                                </p>
                                <p className="text-xs text-muted-foreground uppercase">Date</p>
                            </div>
                            <div className="text-center space-y-2">
                                {/* صورة توقيع وهمية أو اسم المنصة */}
                                <div className="font-handwriting text-2xl text-blue-800 border-t border-gray-400 pt-2 w-40 mx-auto">
                                    SeaCode Academy
                                </div>
                                <p className="text-xs text-muted-foreground uppercase">Instructor / Platform</p>
                            </div>
                        </div>

                        {/* الفوتر */}
                        <div className="mt-8 pt-8 text-xs text-muted-foreground">
                            <p>Certificate ID: {data?.certificateId}</p>
                            <p>Verify at: https://seacode.tech/verify/{data?.certificateId}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function AwardIcon(props: any) {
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
            <circle cx="12" cy="8" r="7" />
            <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
        </svg>
    )
}