"use client";

import { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Zap,
  FileQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface GradeResult {
  score: number;
  cleanCodeTips: string[];
  strengthPoints: string[];
  explanation: string;
}

export function AIGrader({ codeToAnalyze }: { codeToAnalyze: string }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [question, setQuestion] = useState("");
  const { toast } = useToast();

  const analyzeCode = async () => {
    setIsAnalyzing(true);
    setResult(null); // Clear previous results

    try {
      const response = await fetch("/api/analyze-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeToAnalyze, question }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to analyze code.");
      }

      const data: GradeResult = await response.json();
      setResult(data);
      toast({
        title: "Analysis Complete",
        description: "Check the results below.",
      });
    } catch (error: any) {
      console.error("Analysis failed:", error);
      toast({
        title: "Analysis Failed",
        description: error.message || "Could not connect to the AI service.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 p-4">
      <Card className="border-primary/30 bg-gradient-to-br from-primary/10 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Code Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Get instant feedback on your code quality, clean code practices, and
            suggestions for improvement.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FileQuestion className="h-4 w-4" />
              Ask a specific question (optional)
            </label>
            <Textarea
              placeholder="e.g., 'Explain this code to me' or 'How can I refactor this function?'"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="bg-background/50"
              rows={2}
            />
          </div>

          <Button
            className="mt-4 w-full"
            onClick={analyzeCode}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <Zap className="mr-2 h-4 w-4 animate-pulse" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze My Code
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <>
          {/* Score */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Clean Code Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
                  <span className="text-2xl font-bold text-primary">
                    {result.score}
                  </span>
                </div>
                <div className="flex-1">
                  <Progress value={result.score} className="h-3" />
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.score >= 80 ? "Great job!" : "Keep improving!"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Strength points */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-green-500">
                <CheckCircle2 className="h-5 w-5" />
                Strength Points
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.strengthPoints.map((point, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                    {point}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Clean code tips */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-yellow-500">
                <Lightbulb className="h-5 w-5" />
                Clean Code Tips
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.cleanCodeTips.map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-foreground"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}

      {result?.explanation && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Explanation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{
                __html: result.explanation.replace(/\n/g, "<br />"),
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
