"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
    CheckCircle2, Circle, Trash2, Plus, Calendar,
    Target, Play, Pause, RotateCcw, Clock, Trophy
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { format, isPast, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress"; // تأكد إن عندك مكون Progress

export function TaskManager({ timerProps }: { timerProps: any }) {
    // استقبال التايمر من الأب (عشان يفضل شغال في الخلفية)
    const { timeLeft, setTimeLeft, isTimerRunning, setIsTimerRunning, timerMode, setTimerMode, formatTime } = timerProps || {};

    const [activeTab, setActiveTab] = useState<'list' | 'focus'>('list');
    const [tasks, setTasks] = useState<any[]>([]);
    const [newTask, setNewTask] = useState("");
    const [dueTime, setDueTime] = useState("");

    const fetchTasks = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if(!user) return;
        const { data } = await supabase.from("user_tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
        if (data) setTasks(data);
    };
    useEffect(() => { fetchTasks(); }, []);

    const addTask = async () => {
        if (!newTask.trim()) return;
        const { data: { user } } = await supabase.auth.getUser();
        const tempId = Math.random().toString();
        const newTaskObj = { id: tempId, title: newTask, due_at: dueTime || null, is_completed: false, user_id: user?.id };
        setTasks([newTaskObj, ...tasks]);
        await supabase.from("user_tasks").insert({ user_id: user?.id, title: newTask, due_at: dueTime ? new Date(dueTime).toISOString() : null });
        setNewTask(""); setDueTime(""); fetchTasks();
    };

    const toggleTask = async (id: string, current: boolean) => {
        setTasks(tasks.map(t => t.id === id ? { ...t, is_completed: !current } : t));
        await supabase.from("user_tasks").update({ is_completed: !current }).eq("id", id);
    };

    const deleteTask = async (id: string) => {
        setTasks(tasks.filter(t => t.id !== id));
        await supabase.from("user_tasks").delete().eq("id", id);
    };

    // حساب نسبة الإنجاز اليوم
    const completedCount = tasks.filter(t => t.is_completed).length;
    const progressPercent = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

    return (
        <div className="h-full bg-slate-50 dark:bg-[#09090b] flex flex-col overflow-hidden relative">

            {/* Background Glow */}
            <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none" />

            {/* Tabs Header */}
            <div className="p-4 flex justify-center gap-4 z-10">
                <button onClick={() => setActiveTab('list')} className={cn("flex items-center gap-2 px-6 py-2 rounded-full transition-all text-sm font-medium", activeTab === 'list' ? "bg-white dark:bg-zinc-800 shadow-md text-primary" : "text-muted-foreground hover:bg-white/50")}>
                    <CheckCircle2 className="w-4 h-4" /> My Tasks
                </button>
                <button onClick={() => setActiveTab('focus')} className={cn("flex items-center gap-2 px-6 py-2 rounded-full transition-all text-sm font-medium", activeTab === 'focus' ? "bg-white dark:bg-zinc-800 shadow-md text-indigo-500" : "text-muted-foreground hover:bg-white/50")}>
                    <Target className="w-4 h-4" /> Focus Mode
                </button>
            </div>

            {/* --- Tab 1: Stylish Task List --- */}
            {activeTab === 'list' && (
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex-1 flex flex-col px-6 pb-6 overflow-hidden">

                    {/* Daily Progress Widget */}
                    <div className="mb-6 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/20">
                        <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-yellow-300" />
                                <h3 className="font-bold">Daily Goal</h3>
                            </div>
                            <span className="text-xs font-mono bg-white/20 px-2 py-0.5 rounded text-white">{Math.round(progressPercent)}%</span>
                        </div>
                        <Progress value={progressPercent} className="h-2 bg-black/20" indicatorClassName="bg-white" />
                        <p className="text-xs text-indigo-100 mt-2">
                            {progressPercent === 100 ? "Amazing! All done 🎉" : `${tasks.length - completedCount} tasks remaining today.`}
                        </p>
                    </div>

                    {/* Input Area */}
                    <div className="relative mb-4 group">
                        <Input
                            placeholder="Add a new task..."
                            className="pl-4 pr-12 py-6 rounded-xl border-0 shadow-sm bg-white dark:bg-zinc-900 focus-visible:ring-1 focus-visible:ring-primary/50 text-base"
                            value={newTask}
                            onChange={e => setNewTask(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addTask()}
                        />
                        <div className="absolute right-2 top-2 bottom-2 flex items-center gap-1">
                            <Input
                                type="datetime-local"
                                className="w-8 h-8 p-0 border-0 bg-transparent text-transparent file:hidden [&::-webkit-calendar-picker-indicator]:opacity-50 cursor-pointer"
                                value={dueTime}
                                onChange={e => setDueTime(e.target.value)}
                            />
                            <Button size="icon" className="h-8 w-8 rounded-lg shadow-none" onClick={addTask} disabled={!newTask.trim()}>
                                <Plus className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>

                    {/* Tasks List */}
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-10">
                        <AnimatePresence mode="popLayout">
                            {tasks.map(task => (
                                <motion.div
                                    key={task.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className={cn(
                                        "group flex items-center p-4 rounded-xl border bg-white dark:bg-zinc-900 transition-all hover:shadow-md hover:border-primary/20",
                                        task.is_completed && "opacity-50 bg-transparent border-dashed"
                                    )}
                                >
                                    <button onClick={() => toggleTask(task.id, task.is_completed)} className={cn("w-6 h-6 rounded-full border-2 mr-4 flex items-center justify-center transition-all shrink-0", task.is_completed ? "bg-green-500 border-green-500" : "border-slate-300 dark:border-zinc-700 hover:border-primary")}>
                                        {task.is_completed && <CheckCircle2 className="w-4 h-4 text-white" />}
                                    </button>

                                    <div className="flex-1 min-w-0">
                                        <p className={cn("font-medium text-sm transition-all", task.is_completed && "line-through text-muted-foreground")}>{task.title}</p>
                                        {task.due_at && (
                                            <div className={cn("flex items-center gap-1.5 text-[11px] mt-1 font-medium", isPast(new Date(task.due_at)) && !task.is_completed ? "text-red-500" : "text-muted-foreground")}>
                                                <Clock className="w-3 h-3" />
                                                {isToday(new Date(task.due_at)) ? format(new Date(task.due_at), 'h:mm a') : format(new Date(task.due_at), 'MMM d, h:mm a')}
                                            </div>
                                        )}
                                    </div>

                                    <Button variant="ghost" size="icon" onClick={() => deleteTask(task.id)} className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </motion.div>
            )}

            {/* --- Tab 2: Focus Mode (Using Global Timer) --- */}
            {activeTab === 'focus' && (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center p-6 text-center">

                    <div className="relative mb-10">
                        {/* Glowing Ring */}
                        <div className={cn("absolute inset-0 rounded-full blur-3xl opacity-30 animate-pulse", timerMode === 'work' ? "bg-indigo-500" : "bg-emerald-500")} />

                        <svg className="w-64 h-64 -rotate-90 relative z-10 drop-shadow-2xl">
                            <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-muted/10" />
                            <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent"
                                    strokeDasharray={754}
                                    strokeDashoffset={754 - ((timerMode === 'work' ? (25*60 - timeLeft)/(25*60) : (5*60 - timeLeft)/(5*60)) * 754)}
                                    strokeLinecap="round"
                                    className={cn("transition-all duration-1000 ease-in-out", timerMode === 'work' ? "text-indigo-500" : "text-emerald-500")}
                            />
                        </svg>

                        <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                       <span className="text-6xl font-bold tracking-tighter tabular-nums text-foreground">
                           {formatTime(timeLeft)}
                       </span>
                            <span className="text-sm uppercase tracking-widest text-muted-foreground mt-2 font-medium">
                           {isTimerRunning ? "Focusing..." : "Paused"}
                       </span>
                        </div>
                    </div>

                    <div className="flex gap-6 items-center">
                        <Button size="icon" variant="outline" className="h-14 w-14 rounded-full border-2" onClick={() => { setIsTimerRunning(false); setTimeLeft(timerMode === 'work' ? 25*60 : 5*60); }}>
                            <RotateCcw className="w-5 h-5" />
                        </Button>

                        <Button size="lg" className={cn("h-20 w-20 rounded-full shadow-xl hover:scale-105 transition-transform", isTimerRunning ? "bg-amber-500 hover:bg-amber-600" : "bg-primary hover:bg-primary/90")} onClick={() => setIsTimerRunning(!isTimerRunning)}>
                            {isTimerRunning ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                        </Button>

                        <div className="flex flex-col gap-2">
                            <Button variant={timerMode === 'work' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setTimerMode('work'); setTimeLeft(25*60); setIsTimerRunning(false); }} className="rounded-full">
                                Work
                            </Button>
                            <Button variant={timerMode === 'break' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setTimerMode('break'); setTimeLeft(5*60); setIsTimerRunning(false); }} className="rounded-full text-green-600">
                                Break
                            </Button>
                        </div>
                    </div>

                </motion.div>
            )}
        </div>
    );
}