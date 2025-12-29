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
            content: "Hello! I'm SeaCode AI. Ready to code? 🚀",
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
                setMessages((prev) => [...prev, { role: "assistant", content: "I've created a personalized roadmap for you 🗺️" }]);
            }
            else if (data.action === "code") {
                if (data.language) setLanguage(data.language);
                if (data.code) {
                    setDynamicData(data.code);
                    setCode(data.code);
                }
                onModeChange("code");
                setMessages((prev) => [...prev, { role: "assistant", content: `Updating the environment... 💻` }]);
            }
            else if (data.action === "quiz") {
                setDynamicData(data.quiz || []);
                onModeChange("quiz");
                setMessages((prev) => [...prev, { role: "assistant", content: "Let's test your knowledge 🧠" }]);
            }
            else if (data.action === "success") {
                toast({
                    title: "Challenge Solved!",
                    description: "Excellent work, you've mastered this task! 🎉",
                });
                setDynamicData(`// Solved Successfully\n${data.reply}`);
                setMessages((prev) => [...prev, {
                    role: "assistant",
                    content: data.reply || "Congratulations! You solved the challenge correctly. 🏆"
                }]);
            }
            else if (data.action === "notes") {
                onModeChange("notes");
                setMessages((prev) => [...prev, { role: "assistant", content: "Opening your notes... 📝" }]);
            }
            else if (data.action === "tasks" || data.action === "timer") {
                onModeChange("tasks");
                setMessages((prev) => [...prev, { role: "assistant", content: "Here is your Task Manager & Timer ⏳" }]);
            }
            else {
                setMessages((prev) => [...prev, { role: "assistant", content: data.reply || "Thinking..." }]);
                if (activeMode !== "chat" && activeMode !== "code") onModeChange("chat");
            }

        } catch (err) {
            console.error(err);
            setMessages((prev) => [...prev, { role: "assistant", content: "Connection error. Please try again." }]);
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
                                {msg.content}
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
                <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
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
                        { icon: Trophy, text: "Challenge", action: () => handleSend("Give me a coding challenge") },
                        { icon: BrainCircuit, text: "Quiz", action: () => handleSend("Give me a quiz") },
                        { icon: NotebookPen, text: "Notes", action: () => onModeChange("notes") },
                        { icon: Clock, text: "Timer", action: () => onModeChange("tasks") },
                        { icon: Map, text: "Roadmap", action: () => handleSend("Show roadmap") },
                        { icon: Code2, text: "IDE", action: () => onModeChange("code") },
                    ].map((btn, idx) => (
                        <button key={idx} onClick={btn.action} className="flex shrink-0 items-center gap-1.5 px-4 py-2 bg-white dark:bg-zinc-800 rounded-full border text-xs font-medium hover:border-primary hover:text-primary transition-all shadow-sm">
                            <btn.icon className="w-3.5 h-3.5" /> {btn.text}
                        </button>
                    ))}
                </div>

                <div className="relative">
                    <Input
                        value={input}
                        placeholder="Type a message..."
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

function Header({ onBack, title = "Back to Chat", dark = false }: any) {
    return (
        <div className={cn("p-2 flex justify-end border-b transition-colors", dark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-background")}>
            <Button variant="ghost" size="sm" onClick={onBack} className={dark ? "hover:bg-white/10 text-gray-400" : ""}>
                {title}
            </Button>
        </div>
    );
}