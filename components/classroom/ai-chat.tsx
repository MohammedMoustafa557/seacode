"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RoadmapView } from "./tools/roadmap-view";
import { RealIDE } from "./tools/real-ide";
import { NotesTool } from "./tools/notes-tool";
import { TaskManager } from "./tools/task-manager";
import { QuizTool } from "./tools/quiz-tool";
import {
    Send,
    User,
    Map,
    Code2,
    StickyNote,
    CheckSquare,
    Sparkles,
    BrainCircuit,
    Trophy,
    Clock,
    NotebookPen
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCode } from "@/components/providers/code-context";
import { useToast } from "@/components/ui/use-toast";
import ReactMarkdown from "react-markdown"; // 👈 استدعاء المكتبة هنا

interface AIChatProps {
    className?: string;
    activeMode: "chat" | "roadmap" | "code" | "notes" | "tasks" | "quiz";
    onModeChange: (mode: any) => void;
    timerProps?: any;
}

export function AIChat({
                           className,
                           activeMode,
                           onModeChange,
                           timerProps,
                       }: AIChatProps) {
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [messages, setMessages] = useState<any[]>([
        {
            role: "assistant",
            content: "مرحباً! أنا SeaCode AI. جاهز لكتابة الأكواد؟ 🚀",
        },
    ]);
    const [dynamicData, setDynamicData] = useState<any>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    const {
        code,
        language,
        selectedText,
        setLanguage,
        setCode,
    } = useCode();

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, activeMode]);

    /* ===============================
        SEND MESSAGE
    ================================ */
    const handleSend = async (overrideInput?: string) => {
        const messageToSend = overrideInput ?? input;
        if (!messageToSend.trim() || isLoading) return;

        const newUserMessage = { role: "user", content: messageToSend };
        setMessages((prev) => [...prev, newUserMessage]);
        setInput("");
        setIsLoading(true);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: [...messages, newUserMessage],
                    context: {
                        currentCode: code,
                        language,
                        selectedText,
                    },
                }),
            });

            const data = await response.json();

            /* ===============================
                HANDLE AI ACTIONS (Notes & Timer Integration)
            ================================ */

            if (data.action === "roadmap") {
                setDynamicData(data.data || []);
                onModeChange("roadmap");
                setMessages((prev) => [...prev, { role: "assistant", content: "لقد قمت بإنشاء مسار تعلم مخصص لك 🗺️" }]);
            }
            else if (data.action === "code") {
                if (data.language) setLanguage(data.language);
                if (data.code) {
                    setDynamicData(data.code);
                    setCode(data.code);
                }
                onModeChange("code");
                setMessages((prev) => [...prev, { role: "assistant", content: `جاري تحديث بيئة العمل... 💻` }]);
            }
            else if (data.action === "quiz") {
                setDynamicData(data.quiz || []);
                onModeChange("quiz");
                setMessages((prev) => [...prev, { role: "assistant", content: "دعنا نختبر معلوماتك 🧠" }]);
            }
            else if (data.action === "success") {
                toast({
                    title: "Challenge Solved!",
                    description: "عمل ممتاز، لقد أتممت هذا التحدي! 🎉",
                });
                setDynamicData(`// Solved Successfully\n${data.reply}`);
                setMessages((prev) => [...prev, {
                    role: "assistant",
                    content: data.reply || "تهانينا! لقد قمت بحل التحدي بشكل صحيح. 🏆"
                }]);
            }
            else if (data.action === "notes") {
                onModeChange("notes");
                setMessages((prev) => [...prev, { role: "assistant", content: "جاري فتح ملاحظاتك... 📝" }]);
            }
            else if (data.action === "tasks" || data.action === "timer") {
                onModeChange("tasks");
                setMessages((prev) => [...prev, { role: "assistant", content: "إليك مدير المهام والمؤقت ⏳" }]);
            }
            else {
                setMessages((prev) => [...prev, { role: "assistant", content: data.reply || "أفكر..." }]);
                if (activeMode !== "chat" && activeMode !== "code") onModeChange("chat");
            }

        } catch (err) {
            console.error(err);
            setMessages((prev) => [...prev, { role: "assistant", content: "حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى." }]);
        } finally {
            setIsLoading(false);
        }
    };

    /* ===============================
        MODE VIEWS
    ================================ */

    if (activeMode === "tasks") return (
        <div className="h-full flex flex-col bg-background">
            <Header onBack={() => onModeChange("chat")} />
            <TaskManager timerProps={timerProps} />
        </div>
    );

    if (activeMode === "roadmap") return (
        <RoadmapView data={dynamicData} onClose={() => onModeChange("chat")} />
    );

    if (activeMode === "code") return (
        <div className="h-full flex flex-col bg-[#1e1e1e]">
            <Header dark title="Exit Editor" onBack={() => onModeChange("chat")} />
            <RealIDE
                initialCode={dynamicData || ""}
                onSendMessage={(msg) => handleSend(msg)}
            />
        </div>
    );

    if (activeMode === "notes") return (
        <div className="h-full flex flex-col">
            <Header onBack={() => onModeChange("chat")} />
            <NotesTool />
        </div>
    );

    if (activeMode === "quiz") return (
        <div className="h-full flex flex-col bg-white dark:bg-zinc-950">
            <Header title="Exit Quiz" onBack={() => onModeChange("chat")} />
            <div className="bg-background/50 border-b p-4 flex items-center gap-3">
                <BrainCircuit className="w-6 h-6 text-primary animate-pulse" />
                <span className="font-bold text-lg">SeaCode AI Challenge</span>
            </div>
            <div className="flex-1 overflow-hidden">
                <QuizTool questions={dynamicData || []} onRestart={() => onModeChange("chat")} />
            </div>
        </div>
    );

    return (
        <div className={cn("flex flex-col h-full bg-[#f8f9fc] dark:bg-black/20", className)}>
            <div className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar" ref={scrollRef}>
                <AnimatePresence initial={false}>
                    {messages.map((msg, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 15, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ type: "spring", stiffness: 400, damping: 30 }}
                            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                        >
                            <div className={cn(
                                "w-9 h-9 rounded-full flex items-center justify-center shrink-0 border shadow-sm",
                                msg.role === "user" ? "bg-primary border-primary" : "bg-white border-gray-100"
                            )}>
                                {msg.role === "user" ? (
                                    <User className="w-5 h-5 text-white" />
                                ) : (
                                    <img src="/images/bot-icon.svg" className="w-full h-full rounded-full object-cover" onError={(e) => e.currentTarget.src = 'https://cdn-icons-png.flaticon.com/512/4712/4712027.png'} />
                                )}
                            </div>
                            <div className={cn(
                                "relative p-4 max-w-[85%] shadow-sm text-[15px] leading-relaxed",
                                msg.role === "user"
                                    ? "bg-primary text-white rounded-[20px] rounded-tr-sm"
                                    : "bg-white dark:bg-zinc-900 text-foreground border rounded-[20px] rounded-tl-sm shadow-indigo-500/10"
                            )}>
                                {/* 👇 هنا السحر الخاص باللغة العربية والـ Markdown 👇 */}
                                {msg.role === "user" ? (
                                    <div dir="auto">{msg.content}</div>
                                ) : (
                                    <div dir="auto" className="break-words">
                                        <ReactMarkdown
                                            components={{
                                                p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                                ul: ({ node, ...props }) => <ul className="list-disc mx-5 mb-2 space-y-1" {...props} />,
                                                ol: ({ node, ...props }) => <ol className="list-decimal mx-5 mb-2 space-y-1" {...props} />,
                                                li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                                                strong: ({ node, ...props }) => <strong className="font-semibold text-primary" {...props} />,
                                                code: ({ node, ...props }) => <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono text-pink-500" {...props} />,
                                                // 👇 السحر هنا: تحويل رابط الواتساب لزرار احترافي 👇
                                                a: ({ node, href, children, ...props }) => {
                                                    if (href?.includes('wa.me')) {
                                                        return (
                                                            <a
                                                                href={href}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-2.5 px-5 rounded-full mt-4 mb-2 shadow-md hover:shadow-lg transition-all no-underline w-fit"
                                                            >
                                                                {/* أيقونة واتساب */}
                                                                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                                                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                                                </svg>
                                                                {children}
                                                            </a>
                                                        );
                                                    }
                                                    // أي رابط تاني عادي هيظهر بلون أزرق وتحته خط
                                                    return <a href={href} className="text-primary hover:underline font-bold" target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
                                                }
                                            }}
                                        >
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
                {isLoading && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2 pl-12">
                        <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    </motion.div>
                )}
            </div>

            {/* INPUT & QUICK ACTIONS */}
            <div className="p-4 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md border-t">
                <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar" dir="ltr">
                    <button
                        onClick={() => {
                            if (!selectedText) return alert("Please select code in the IDE first!");
                            handleSend(`Explain this part of my code:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``);
                        }}
                        className="flex shrink-0 items-center gap-1.5 px-4 py-2 bg-amber-50 text-amber-700 rounded-full border border-amber-200 text-xs font-bold hover:bg-amber-100 transition-all"
                    >
                        <Sparkles className="w-3.5 h-3.5" /> Explain Selection
                    </button>
                    {[
                        { icon: Trophy, text: "Challenge", action: () => handleSend("أعطني تحدي برمجي لحله") },
                        { icon: BrainCircuit, text: "Quiz", action: () => handleSend("أعطني اختبار قصير (Quiz)") },
                        { icon: NotebookPen, text: "Notes", action: () => onModeChange("notes") },
                        { icon: Clock, text: "Timer", action: () => onModeChange("tasks") },
                        { icon: Map, text: "Roadmap", action: () => handleSend("اعرض مسار التعلم الخاص بي") },
                        { icon: Code2, text: "IDE", action: () => onModeChange("code") },
                    ].map((btn, idx) => (
                        <button key={idx} onClick={btn.action} className="flex shrink-0 items-center gap-1.5 px-4 py-2 bg-white dark:bg-zinc-800 rounded-full border text-xs font-medium hover:border-primary hover:text-primary transition-all shadow-sm">
                            <btn.icon className="w-3.5 h-3.5" /> {btn.text}
                        </button>
                    ))}
                </div>

                <div className="relative" dir="auto">
                    <Input
                        value={input}
                        placeholder="اكتب رسالتك هنا..."
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                        disabled={isLoading}
                        className="rounded-2xl pr-12 py-6 bg-white dark:bg-zinc-950 border-gray-200 focus-visible:ring-primary"
                    />
                    <Button
                        size="icon"
                        className="absolute right-1.5 top-1.5 rounded-xl h-9 w-9"
                        onClick={() => handleSend()}
                        disabled={isLoading || !input.trim()}
                    >
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

function Header({ onBack, title = "العودة للمحادثة", dark = false }: any) {
    return (
        <div className={cn("p-2 flex justify-end border-b transition-colors", dark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-background")}>
            <Button variant="ghost" size="sm" onClick={onBack} className={dark ? "hover:bg-white/10 text-gray-400" : ""}>
                {title}
            </Button>
        </div>
    );
}