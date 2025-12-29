"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Award, Calendar, ExternalLink, Loader2, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { CertificateView } from "@/components/certificates/certificate-view";
import Link from "next/link";

export default function CertificatesPage() {
    const { user } = useAuth();
    const [certificates, setCertificates] = useState<any[]>([]);
    const [studentName, setStudentName] = useState<string>(""); // سنخزن الاسم هنا
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            try {
                // 1. جلب الاسم الكامل من جدول البروفايل بشكل منفصل (لتجنب خطأ العلاقات)
                const { data: profileData } = await supabase
                    .from("profiles")
                    .select("full_name")
                    .eq("id", user.id)
                    .single();

                // تحديد الاسم النهائي (من البروفايل، أو من بيانات الدخول، أو افتراضي)
                const nameToUse = profileData?.full_name || user.user_metadata?.full_name || "Valued Student";
                setStudentName(nameToUse);

                // 2. جلب الشهادات (بدون محاولة ربطها بجدول profiles المسبب للمشكلة)
                const { data: certsData, error: certsError } = await supabase
                    .from("certificates")
                    .select(`
            id,
            issued_at,
            certificate_code,
            courses ( title, instructor_id )
          `)
                    .eq("user_id", user.id)
                    .order("issued_at", { ascending: false });

                if (certsError) throw certsError;

                setCertificates(certsData || []);

            } catch (error: any) {
                console.error("Error fetching data:", error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-10 px-4">
            {/* Header */}
            <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-yellow-100 rounded-full dark:bg-yellow-900/20">
                        <Award className="h-8 w-8 text-yellow-600 dark:text-yellow-500" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">My Certificates</h1>
                        <p className="text-muted-foreground">Here you can view and download your earned certificates.</p>
                    </div>
                </div>
                <Button variant="outline" asChild>
                    <Link href="/dashboard">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                    </Link>
                </Button>
            </div>

            {/* Certificates Grid */}
            {certificates.length === 0 ? (
                <div className="text-center py-20 bg-muted/20 rounded-xl border-2 border-dashed">
                    <Award className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                    <h3 className="text-xl font-semibold">No certificates yet</h3>
                    <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                        You haven't earned any certificates yet. Complete courses to unlock them!
                    </p>
                    <Button asChild className="mt-6">
                        <Link href="/courses">Start Learning</Link>
                    </Button>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {certificates.map((cert) => (
                        <Card key={cert.id} className="group hover:shadow-lg transition-all border-l-4 border-l-yellow-500 overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="line-clamp-2 leading-tight text-lg">
                                    {cert.courses.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                                    <Calendar className="h-4 w-4" />
                                    Issued: {new Date(cert.issued_at).toLocaleDateString()}
                                </div>
                                {/* كود الشهادة */}
                                <div className="bg-secondary/50 p-2 rounded text-xs font-mono text-center text-muted-foreground">
                                    ID: {cert.certificate_code}
                                </div>
                            </CardContent>
                            <CardFooter className="bg-muted/10 pt-4">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button className="w-full gap-2" variant="default">
                                            <ExternalLink className="h-4 w-4" /> View & Download
                                        </Button>
                                    </DialogTrigger>

                                    {/* نافذة عرض الشهادة */}
                                    <DialogContent className="max-w-5xl w-full p-4 md:p-6 bg-white overflow-hidden">
                                        <DialogTitle className="sr-only">
                                            Certificate for {cert.courses.title}
                                        </DialogTitle>

                                        <CertificateView
                                            studentName={studentName} // ✅ نمرر الاسم الذي جلبناه بشكل منفصل
                                            courseName={cert.courses.title}
                                            date={cert.issued_at}
                                            code={cert.certificate_code}
                                        />
                                    </DialogContent>
                                </Dialog>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}