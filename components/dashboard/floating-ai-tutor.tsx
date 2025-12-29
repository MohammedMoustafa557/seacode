"use client";

import { useState, useEffect, useRef } from "react";
import { X, Minus, Play, Pause, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AIChat } from "@/components/classroom/ai-chat";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export function FloatingAITutor() {
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [currentMode, setCurrentMode] = useState<'chat' | 'roadmap' | 'code' | 'notes' | 'tasks'>('chat');

    // 👇 إضافة: حالة لمعرفة هل نحن على موبايل أم لا
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);


    const isExpandedMode = ['code', 'roadmap', 'tasks', 'quiz'].includes(currentMode);
    // --- Timer Logic ---
    const [timeLeft, setTimeLeft] = useState(25 * 60);
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
    const timerRef = useRef<any>(null);

    useEffect(() => {
        if (isTimerRunning && timeLeft > 0) {
            timerRef.current = setInterval(() => setTimeLeft((p) => p - 1), 1000);
        } else if (timeLeft === 0) {
            setIsTimerRunning(false);
            new Audio('/sounds/notification.mp3').play().catch(() => {});
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [isTimerRunning, timeLeft]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };
    const timerProps = { timeLeft, setTimeLeft, isTimerRunning, setIsTimerRunning, timerMode, setTimerMode, formatTime };

    const isCentered = isOpen && !isMinimized && isExpandedMode;

    // 👇 إعدادات الموقع بناءً على الجهاز (موبايل أو ديسكتوب)
    const positionSettings = {
        minimized: {
            right: isMobile ? 16 : -260, // على الموبايل نقرب شوية من الحافة
            bottom: isMobile ? 80 : 32, // نرفعه شوية على الموبايل عشان الناف بار
        },
        chatMode: {
            width: isMobile ? "92vw" : "420px", // عرض كامل تقريباً للموبايل
            height: isMobile ? "75vh" : "650px",
            right: isMobile ? "4vw" : 32, // توسيط تقريبي للموبايل
            bottom: isMobile ? 20 : 32,
        },
        trigger: {
            right: isMobile ? 16 : 32,
            bottom: isMobile ? 20 : 62,
        }
    };

    return (
        <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
            <AnimatePresence mode="wait">

                {/* 1. Minimized Widget */}
                {isOpen && isMinimized && (
                    <motion.div
                        layoutId="tutor-window"
                        // 👇 تم إصلاح القيم هنا لتكون ديناميكية وسليمة
                        initial={{ opacity: 0, scale: 0.8, right: positionSettings.minimized.right, bottom: positionSettings.minimized.bottom, left: "auto", top: "auto", x: 0, y: 0 }}
                        animate={{ opacity: 1, scale: 1, right: positionSettings.minimized.right, bottom: positionSettings.minimized.bottom, left: "auto", top: "auto", x: 0, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, right: positionSettings.minimized.right, bottom: positionSettings.minimized.bottom }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                        className="absolute pointer-events-auto"
                    >
                        <div
                            className="relative w-20 h-20 flex items-center justify-center group cursor-pointer"
                            onClick={() => setIsMinimized(false)}
                        >
                            <div className="absolute inset-0 bg-background/80 backdrop-blur-xl rounded-full shadow-2xl border border-white/20" />
                            <svg className="absolute inset-0 w-full h-full -rotate-90 p-1">
                                <circle cx="50%" cy="50%" r="36" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-muted/10" />
                                <circle cx="50%" cy="50%" r="36" stroke="currentColor" strokeWidth="4" fill="transparent"
                                        strokeDasharray={226}
                                        strokeDashoffset={226 - ((timerMode === 'work' ? (25*60 - timeLeft)/(25*60) : (5*60 - timeLeft)/(5*60)) * 226)}
                                        className={cn("transition-all duration-1000", timerMode === 'work' ? "text-indigo-500" : "text-emerald-500")}
                                        strokeLinecap="round"
                                />
                            </svg>
                            <div className="relative z-10 flex flex-col items-center justify-center">
                                <span className="font-mono font-bold text-sm text-foreground">{formatTime(timeLeft)}</span>
                                <span className="text-[9px] uppercase font-bold text-muted-foreground">{timerMode}</span>
                                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-white">
                                    <Maximize2 className="w-6 h-6" />
                                </div>
                            </div>
                            <button
                                onClick={(e) => { e.stopPropagation(); setIsTimerRunning(!isTimerRunning); }}
                                className="absolute -top-1 -right-1 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform z-20"
                            >
                                {isTimerRunning ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 ml-0.5 fill-current" />}
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* 2. Main Window */}
                {isOpen && !isMinimized && (
                    <motion.div
                        layoutId="tutor-window"
                        initial={isCentered
                            ? { opacity: 0, scale: 0.9, left: "50%", top: "50%", x: "-50%", y: "-50%", right: "auto", bottom: "auto" }
                            : { opacity: 0, scale: 0.9, right: positionSettings.chatMode.right, bottom: positionSettings.chatMode.bottom, left: "auto", top: "auto", x: 0, y: 0 }
                        }
                        animate={isCentered
                            ? { opacity: 1, scale: 1, left: "50%", top: "50%", x: "-50%", y: "-50%", width: isMobile ? "95vw" : "90vw", height: isMobile ? "90vh" : "90vh", right: "auto", bottom: "auto" }
                            : { opacity: 1, scale: 1, right: positionSettings.chatMode.right, bottom: positionSettings.chatMode.bottom, width: positionSettings.chatMode.width, height: positionSettings.chatMode.height, left: "auto", top: "auto", x: 0, y: 0 }
                        }
                        exit={isCentered
                            ? { opacity: 0, scale: 0.9 }
                            : { opacity: 0, scale: 0.9, right: positionSettings.chatMode.right, bottom: positionSettings.chatMode.bottom }
                        }
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className={cn(
                            "absolute pointer-events-auto flex flex-col overflow-hidden z-50",
                            "bg-white/90 dark:bg-zinc-950/90 backdrop-blur-2xl",
                            "rounded-[32px] border border-white/20",
                            "shadow-2xl"
                        )}
                        style={{ maxWidth: isCentered ? "1600px" : (isMobile ? "100%" : "420px") }}
                    >
                        <div className="p-4 px-5 flex items-center justify-between border-b border-black/5 dark:border-white/5 bg-white/5 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-tr from-primary/50 to-purple-500/50">
                                    <div className="w-full h-full rounded-full overflow-hidden border-2 border-background">
                                        <img src="/images/bot-icon.svg" alt="AI" className="w-full h-full object-cover" onError={(e) => e.currentTarget.src = 'https://cdn-icons-png.flaticon.com/512/4712/4712027.png'} />
                                    </div>
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm leading-none">SeaCode AI</h3>
                                    <span className="text-[10px] font-medium text-green-500 flex items-center gap-1 mt-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Online
                                    </span>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10" onClick={() => setIsMinimized(true)}><Minus className="w-4 h-4" /></Button>
                                {/* ✅ التعديل المطلوب: عند الضغط على X نعود لوضع الشات */}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-full bg-black/5 hover:bg-red-500/10 hover:text-red-500 dark:bg-white/5"
                                    onClick={() => {
                                        setIsOpen(false);
                                        setCurrentMode('chat');
                                    }}
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden relative">
                            <AIChat activeMode={currentMode} onModeChange={setCurrentMode} timerProps={timerProps} />
                        </div>
                    </motion.div>
                )}
                {/* 3. Trigger Button */}
                {!isOpen && (
                    <motion.button
                        layoutId="tutor-window"
                        // 👇 مكان الزرار متجاوب
                        initial={{ right: positionSettings.trigger.right, bottom: positionSettings.trigger.bottom }}
                        animate={{ right: positionSettings.trigger.right, bottom: positionSettings.trigger.bottom }}
                        onClick={() => { setIsOpen(true); setIsMinimized(false); }}
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        className="absolute pointer-events-auto h-20 w-20 group z-50"
                    >
                        <div className="absolute inset-0 bg-primary/40 rounded-full blur-xl group-hover:blur-2xl transition-all duration-500 animate-pulse" />
                        <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-white shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)]">
                            <img src="/images/bot-icon.svg" alt="Chat" className="w-full h-full object-cover" onError={(e) => e.currentTarget.src = 'https://cdn-icons-png.flaticon.com/512/4712/4712027.png'} />
                        </div>
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    );
}