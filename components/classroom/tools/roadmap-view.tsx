"use client";

import { motion } from "framer-motion";
import { CheckCircle2, BookOpen, Lock, ArrowLeft, Map, Clock, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link"; // 👈 استدعاء للتوجيه للصفحات

interface RoadmapStep {
    title: string;
    description?: string;
    desc?: string;
    duration?: string;
    status?: string;
    isEnrolled?: boolean; // 👈 جديدة: هل الطالب مشترك؟
    courseLink?: string;  // 👈 جديدة: رابط الكورس
}

interface RoadmapViewProps {
    data: RoadmapStep[];
    onClose: () => void;
}

export function RoadmapView({ data, onClose }: RoadmapViewProps) {
    const steps = data || [];

    return (
        <div className="h-full flex flex-col bg-slate-50 dark:bg-zinc-900/50 overflow-hidden" dir="rtl">
            {/* Header */}
            <div className="p-6 border-b bg-background/50 backdrop-blur sticky top-0 z-10 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Map className="text-primary w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            مسار التعلم المخصص
                        </h2>
                        <p className="text-muted-foreground text-sm">تم إنشاؤه بواسطة SeaCode AI بناءً على مستواك</p>
                    </div>
                </div>
                <Button variant="outline" onClick={onClose} className="hover:bg-red-50 hover:text-red-500 transition-colors">
                    العودة للمحادثة
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 no-scrollbar">
                <div className="relative max-w-3xl mx-auto pb-10">
                    {/* الخط الراسي المتصل */}
                    <div className="absolute right-[31px] top-4 bottom-0 w-0.5 bg-border" />

                    <div className="space-y-8 relative z-10">
                        {steps.length === 0 ? (
                            <div className="text-center text-muted-foreground mt-10 animate-pulse">
                                جاري رسم المسار...
                            </div>
                        ) : (
                            steps.map((step, idx) => {
                                const currentStatus = step.status || (idx === 0 ? 'current' : 'upcoming');
                                const description = step.description || step.desc || "";
                                // نفترض أن الطالب مشترك كافتراضي لو الذكاء الاصطناعي مبعتش القيمة
                                const isEnrolled = step.isEnrolled !== false;
                                const link = step.courseLink || "/courses";

                                return (
                                    <motion.div
                                        key={idx}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.15, type: "spring", stiffness: 100 }}
                                        className="relative flex gap-6 group"
                                    >
                                        {/* الأيقونة الدائرية */}
                                        <div className={`relative z-10 flex-shrink-0 w-16 h-16 flex items-center justify-center rounded-full border-4 shadow-sm transition-all duration-300
                                            ${currentStatus === 'completed' ? 'bg-green-100 border-green-500 text-green-600' :
                                            currentStatus === 'current' ? 'bg-primary/10 border-primary text-primary animate-pulse shadow-[0_0_15px_rgba(var(--primary),0.2)]' :
                                                'bg-muted border-border text-muted-foreground group-hover:border-primary/30'}
                                        `}>
                                            {currentStatus === 'completed' ? <CheckCircle2 className="w-8 h-8" /> :
                                                currentStatus === 'current' ? <BookOpen className="w-8 h-8" /> :
                                                    <Lock className="w-6 h-6 opacity-50" />}
                                        </div>

                                        {/* الكارت */}
                                        <div className={`flex-1 p-5 rounded-xl border transition-all duration-300 hover:shadow-md
                                            ${currentStatus === 'current' ? 'bg-background border-primary/50 ring-1 ring-primary/20 scale-[1.02]' : 'bg-card border-border hover:border-primary/30'}
                                        `}>
                                            <div className="flex flex-col sm:flex-row justify-between items-start mb-3 gap-2">
                                                <h3 className={`text-lg font-bold ${currentStatus === 'completed' ? 'text-muted-foreground line-through decoration-2 decoration-green-500/50' : 'text-foreground'}`}>
                                                    {step.title}
                                                </h3>

                                                <div className="flex gap-2 items-center shrink-0">
                                                    {step.duration && (
                                                        <span className="flex items-center gap-1.5 text-[11px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2.5 py-1 rounded-md">
                                                            <Clock className="w-3.5 h-3.5" /> {step.duration}
                                                        </span>
                                                    )}
                                                    <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full
                                                        ${currentStatus === 'completed' ? 'bg-green-100 text-green-700' :
                                                        currentStatus === 'current' ? 'bg-primary/10 text-primary' :
                                                            'bg-muted text-muted-foreground'}
                                                    `}>
                                                        {currentStatus === 'completed' ? 'مكتمل' : currentStatus === 'current' ? 'جاري الآن' : 'مغلق'}
                                                    </span>
                                                </div>
                                            </div>

                                            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{description}</p>

                                            {/* 👇 الأزرار السحرية 👇 */}
                                            {currentStatus === 'current' && (
                                                <div className="mt-4 pt-4 border-t border-dashed border-border flex flex-wrap gap-3">
                                                    {isEnrolled ? (
                                                        <Link href={link} className="w-full sm:w-auto">
                                                            <Button size="sm" className="gap-2 w-full font-bold">
                                                                ابدأ التعلم <ArrowLeft className="w-4 h-4" />
                                                            </Button>
                                                        </Link>
                                                    ) : (
                                                        <>
                                                            <Button size="sm" variant="outline" className="gap-2 w-full sm:w-auto font-bold opacity-60 cursor-not-allowed">
                                                                <Lock className="w-4 h-4" /> ابدأ التعلم
                                                            </Button>
                                                            <Link href="/courses" className="w-full sm:w-auto">
                                                                <Button size="sm" className="gap-2 w-full font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-none shadow-md">
                                                                    اشترك الآن <ShoppingCart className="w-4 h-4" />
                                                                </Button>
                                                            </Link>
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}