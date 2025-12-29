"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { ArrowRight, X, Sparkles, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface RecommendedCourse {
    id: string;
    title: string;
    description: string;
    price: number;
    image_url?: string;
    level?: string;
}

interface CourseRecommendationProps {
    open: boolean;
    onClose: () => void;
    nextCourse: RecommendedCourse | null;
}

export function CourseRecommendation({ open, onClose, nextCourse }: CourseRecommendationProps) {
    const router = useRouter();
    const [isVisible, setIsVisible] = useState(false);

    // تأثير دخول (Animation) بسيط
    useEffect(() => {
        if (open) {
            // تأخير بسيط عشان الأنيميشن يشتغل
            const timer = setTimeout(() => setIsVisible(true), 100);
            return () => clearTimeout(timer);
        } else {
            setIsVisible(false);
        }
    }, [open]);

    if (!nextCourse || !open) return null;

    return (
        <div
            className={cn(
                "fixed bottom-4 right-4 z-50 w-full max-w-sm transition-all duration-500 ease-in-out transform",
                isVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
            )}
        >
            <Card className="border-l-4 border-l-primary shadow-2xl bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
                {/* زر الإغلاق */}
                <button
                    onClick={onClose}
                    className="absolute top-2 right-2 p-1 rounded-full hover:bg-muted text-muted-foreground transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>

                <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-center gap-2">
                        <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20 border-none px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold">
                            <Sparkles className="w-3 h-3 mr-1" /> Recommended Next
                        </Badge>
                    </div>
                    <h3 className="font-bold text-lg leading-tight mt-1 line-clamp-1">
                        {nextCourse.title}
                    </h3>
                </CardHeader>

                <CardContent className="pb-2 px-4">
                    <div className="flex gap-3">
                        {/* صورة الكورس */}
                        <div className="w-20 h-20 shrink-0 rounded-md overflow-hidden bg-muted relative border">
                            {nextCourse.image_url ? (
                                <img
                                    src={nextCourse.image_url}
                                    alt={nextCourse.title}
                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <div className="flex items-center justify-center h-full w-full bg-secondary">
                                    <Sparkles className="w-8 h-8 text-muted-foreground/30" />
                                </div>
                            )}
                        </div>

                        {/* التفاصيل */}
                        <div className="flex flex-col justify-between py-0.5">
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                {nextCourse.description || "Master the next level of skills with this advanced course."}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="font-bold text-primary">${nextCourse.price}</span>
                                {nextCourse.level && (
                                    <span className="text-[10px] text-muted-foreground border px-1 rounded">
                                        {nextCourse.level}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="pt-2 pb-4 px-4 gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={onClose}
                    >
                        Later
                    </Button>
                    <Button
                        size="sm"
                        className="flex-[2] text-xs gap-1 shadow-md shadow-primary/20"
                        onClick={() => router.push(`/courses/${nextCourse.id}`)}
                    >
                        View Course <ArrowRight className="w-3 h-3" />
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}