"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, ArrowRight, RefreshCcw } from "lucide-react";

interface Question {
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
}

export function QuizTool({ questions, onRestart }: { questions: Question[], onRestart: () => void }) {
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
    const [showResult, setShowResult] = useState(false);
    const [score, setScore] = useState(0);

    const currentQ = questions[currentIdx];

    const handleAnswer = (idx: number) => {
        if (selectedIdx !== null) return;
        setSelectedIdx(idx);
        if (idx === currentQ.correctAnswer) setScore(s => s + 1);
    };

    const nextQuestion = () => {
        if (currentIdx < questions.length - 1) {
            setCurrentIdx(c => c + 1);
            setSelectedIdx(null);
        } else {
            setShowResult(true);
        }
    };

    if (showResult) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6 bg-white dark:bg-zinc-950">
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-4xl font-bold">
                    {Math.round((score / questions.length) * 100)}%
                </div>
                <h2 className="text-2xl font-bold">Quiz Completed!</h2>
                <p className="text-muted-foreground">You got {score} out of {questions.length} questions correct.</p>
                <Button onClick={onRestart} className="rounded-full">
                    <RefreshCcw className="w-4 h-4 mr-2" /> Try Another Topic
                </Button>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col p-6 bg-white dark:bg-zinc-950 overflow-y-auto">
            <div className="flex justify-between items-center mb-8">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                    Question {currentIdx + 1} of {questions.length}
                </span>
                <div className="h-1.5 w-32 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-primary transition-all duration-500"
                        style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                    />
                </div>
            </div>

            <h2 className="text-xl font-bold mb-8 leading-tight">{currentQ.question}</h2>

            <div className="space-y-3 mb-8">
                {currentQ.options.map((opt, i) => {
                    const isCorrect = i === currentQ.correctAnswer;
                    const isSelected = i === selectedIdx;

                    return (
                        <button
                            key={i}
                            onClick={() => handleAnswer(i)}
                            disabled={selectedIdx !== null}
                            className={cn(
                                "w-full p-4 rounded-2xl border-2 text-left transition-all flex justify-between items-center",
                                selectedIdx === null
                                    ? "border-gray-100 dark:border-zinc-800 hover:border-primary/50 bg-transparent"
                                    : isCorrect
                                        ? "border-green-500 bg-green-50/50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                                        : isSelected
                                            ? "border-red-500 bg-red-50/50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                                            : "border-gray-100 dark:border-zinc-800 opacity-50"
                            )}
                        >
                            <span className="font-medium">{opt}</span>
                            {selectedIdx !== null && isCorrect && <CheckCircle2 className="w-5 h-5" />}
                            {selectedIdx !== null && isSelected && !isCorrect && <XCircle className="w-5 h-5" />}
                        </button>
                    );
                })}
            </div>

            <AnimatePresence>
                {selectedIdx !== null && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 text-sm text-muted-foreground">
                            <strong>Explanation:</strong> {currentQ.explanation}
                        </div>
                        <Button onClick={nextQuestion} className="w-full rounded-full py-6 text-lg font-bold">
                            {currentIdx < questions.length - 1 ? "Next Question" : "See Results"} <ArrowRight className="ml-2 w-5 h-5" />
                        </Button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function cn(...inputs: any) {
    return inputs.filter(Boolean).join(" ");
}