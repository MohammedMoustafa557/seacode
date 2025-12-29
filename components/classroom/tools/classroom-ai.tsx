"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Lightbulb, BrainCircuit, Terminal, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCode } from "@/components/providers/code-context";

interface ClassroomAIProps {
    terminalOutput?: string;
    challengeGoal?: string;
    language?: string;
}

export function ClassroomAI({ terminalOutput, challengeGoal, language: propsLanguage }: ClassroomAIProps) {
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [messages, setMessages] = useState<any[]>([
        {
            role: "assistant",
            content:
                "I'm monitoring your code and terminal. How can I help you improve your logic today? 🛠️",
        },
    ]);

    const { code, setCode, setLanguage } = useCode();
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async (overrideInput?: string) => {
        const messageToSend = overrideInput ?? input;
        if (!messageToSend.trim() || isLoading) return;

        const newUserMessage = { role: "user", content: messageToSend };
        const updatedMessages = [...messages, newUserMessage];

        setMessages(updatedMessages);
        setInput("");
        setIsLoading(true);

        try {
            console.log("DEBUG - Sending Language to AI:", propsLanguage);

            const response = await fetch("/api/classroom-ai", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: updatedMessages,
                    context: {
                        currentCode: code,
                        language: propsLanguage || "javascript",
                        terminalOutput: terminalOutput || "No output yet",
                        challengeGoal: challengeGoal || "Analyze the current workspace logic",
                    },
                }),
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text);
            }

            const data = await response.json();

            if (data.action === "code") {
                if (data.code) setCode(data.code);
                if (data.language) setLanguage(data.language);

                setMessages((prev) => [
                    ...prev,
                    {
                        role: "assistant",
                        content:
                            data.explanation ||
                            "I've updated the code for you in the workspace.",
                    },
                ]);
            } else if (
                data.action === "hint" ||
                data.action === "chat" ||
                data.action === "success"
            ) {
                setMessages((prev) => [
                    ...prev,
                    { role: "assistant", content: data.reply },
                ]);
            }
        } catch (error) {
            console.error("ClassroomAI error:", error);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: "❌ System Error. Make sure the API is linked to your Workspace.",
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const hasError =
        terminalOutput?.toLowerCase().includes("error") ||
        terminalOutput?.toLowerCase().includes("failed");

    return (
        // ✅ 1. الخلفية والحدود: استبدال الألوان الثابتة بمتغيرات الثيم
        <div className="flex flex-col h-full bg-background border-l border-border w-full shadow-2xl relative">

            {/* Header */}
            <div className="p-3 border-b border-border bg-card/50 backdrop-blur-md flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-primary">
                    <BrainCircuit className="w-5 h-5 neon-glow" />
                    <span className="text-xs font-bold uppercase tracking-tighter text-foreground">
                        AI Assistant
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {/* Badge */}
                    <span className="text-[10px] bg-secondary/50 px-2 py-0.5 rounded text-secondary-foreground border border-border/50 font-medium">
                        {propsLanguage?.toUpperCase()}
                    </span>

                    {hasError && (
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] text-destructive font-bold animate-pulse">ERROR</span>
                            <motion.div
                                animate={{ scale: [1, 1.2, 1], opacity: [1, 0.5, 1] }}
                                transition={{ repeat: Infinity, duration: 1.2 }}
                                className="h-2 w-2 rounded-full bg-destructive shadow-[0_0_10px_currentColor]"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Area */}
            {/* ✅ 2. الخلفية: جعلناها شفافة أو تابعة للـ Background عشان تظهر جمال الألوان */}
            <div
                className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-gradient-to-b from-background to-background/50"
                ref={scrollRef}
            >
                <AnimatePresence initial={false}>
                    {messages.map((msg, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                                "flex flex-col",
                                msg.role === "user"
                                    ? "items-end"
                                    : "items-start"
                            )}
                        >
                            <div
                                className={cn(
                                    "max-w-[85%] p-3 rounded-2xl text-[13px] leading-relaxed shadow-sm transition-all",
                                    msg.role === "user"
                                        // ✅ 3. رسائل المستخدم: تأخذ اللون الـ Primary (الوردي/البنفسجي)
                                        ? "bg-primary text-primary-foreground rounded-tr-none shadow-[0_0_15px_rgba(var(--primary),0.3)]"
                                        // ✅ 4. رسائل المساعد: تأخذ لون الكروت الهادئ
                                        : "bg-muted/80 backdrop-blur-sm text-foreground border border-border rounded-tl-none"
                                )}
                            >
                                {msg.content}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {isLoading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-2 text-[10px] text-primary font-mono"
                    >
                        <Code2 className="w-3 h-3 animate-spin" />
                        Analyzing Logic...
                    </motion.div>
                )}
            </div>

            {/* Technical Actions */}
            <div className="p-3 grid grid-cols-2 gap-2 border-t border-border bg-card/30 backdrop-blur-sm shrink-0">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        handleSend(
                            `Based on my current ${propsLanguage} code, give me a hint.`
                        )
                    }
                    className="h-8 text-[10px] bg-secondary/20 border-border hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all active:scale-95"
                >
                    <Lightbulb className="w-3.5 h-3.5 mr-1.5" />
                    Hint
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        handleSend(
                            `Analyze my ${propsLanguage} terminal error.`
                        )
                    }
                    className={cn(
                        "h-8 text-[10px] border-border transition-all active:scale-95",
                        hasError
                            ? "text-destructive border-destructive/50 bg-destructive/10 animate-pulse hover:bg-destructive/20"
                            : "bg-secondary/20 text-muted-foreground hover:bg-secondary/40"
                    )}
                    disabled={!terminalOutput}
                >
                    <Terminal className="w-3.5 h-3.5 mr-1.5" />
                    Debug
                </Button>
            </div>

            {/* Input Area */}
            <div className="p-4 bg-background border-t border-border shrink-0">
                <div className="relative group">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) =>
                            e.key === "Enter" && handleSend()
                        }
                        placeholder={`Ask AI about your ${propsLanguage} code...`}
                        // ✅ 5. تحسين شكل الإدخال ليتناسب مع الثيم الجديد
                        className="h-10 bg-muted/50 border-border text-foreground text-xs rounded-xl pr-12 focus-visible:ring-primary focus-visible:border-primary/50 transition-all group-hover:border-primary/30 placeholder:text-muted-foreground/70 shadow-inner"
                    />
                    <button
                        onClick={() => handleSend()}
                        disabled={isLoading || !input.trim()}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary disabled:opacity-50 transition-colors"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}