"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { generateChallenge } from "@/app/tournament/ai-actions";
import { createTournament } from "@/app/tournament/actions";
import { toast } from "sonner";
import { Loader2, Wand2 } from "lucide-react";
import { Label } from "@/components/ui/label";

const formSchema = z.object({
  title: z.string().min(3, "Title too short"),
  description: z.string().min(5, "Description too short"),
  start_time: z.string().min(1, "Start time required"),
  durationMinutes: z.coerce.number().min(5, "Min 5 minutes"),
  challengeTitle: z.string().min(3, "Challenge title required"),
  challengeDesc: z.string().min(10, "Challenge description required"),
  starterCode: z.string().min(10, "Starter code required"),
  testCode: z.string().min(10, "Test code required"),
  aiTopic: z.string().optional(),
});

export function CreateTournamentForm() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      start_time: "",
      durationMinutes: 30,
      challengeTitle: "",
      challengeDesc: "",
      starterCode: "function solution() {\n  // Write your code here\n}",
      testCode: "// Write test cases here\n// console.log('PASSED') if success",
      aiTopic: "",
    },
  });

  async function onGenerateAI() {
    const topic = form.getValues("aiTopic");
    if (!topic) {
      toast.error("Please enter a topic for AI generation");
      return;
    }

    setIsGenerating(true);
    const result = await generateChallenge(topic);
    setIsGenerating(false);

    if (result.success && result.data) {
      form.setValue("challengeTitle", result.data.title);
      form.setValue("challengeDesc", result.data.description);
      form.setValue("starterCode", result.data.starter_code);
      form.setValue("testCode", result.data.test_code);
      toast.success("Challenge generated successfully!");
    } else {
      toast.error(result.error || "Failed to generate");
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);

    // Calculate timer_end
    const start = new Date(values.start_time);
    const end = new Date(start.getTime() + values.durationMinutes * 60000);

    const result = await createTournament({
      title: values.title,
      description: values.description,
      start_time: new Date(values.start_time).toISOString(),
      timer_end: end.toISOString(),
      challenge_data: {
        title: values.challengeTitle,
        description: values.challengeDesc,
        starter_code: values.starterCode,
        test_code: values.testCode,
      },
    });

    setIsSubmitting(false);

    if (result.success) {
      toast.success("Tournament created!");
      form.reset();
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Create New Tournament</CardTitle>
        <CardDescription>Set up a coding battle for your students.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tournament Title</Label>
              <Input {...form.register("title")} placeholder="e.g. Algo Battle Royale" />
              {form.formState.errors.title && <p className="text-red-500 text-sm">{form.formState.errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input {...form.register("description")} placeholder="Short description" />
              {form.formState.errors.description && <p className="text-red-500 text-sm">{form.formState.errors.description.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Start Time</Label>
              <Input type="datetime-local" {...form.register("start_time")} />
              {form.formState.errors.start_time && <p className="text-red-500 text-sm">{form.formState.errors.start_time.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Duration (Minutes)</Label>
              <Input type="number" {...form.register("durationMinutes")} />
              {form.formState.errors.durationMinutes && <p className="text-red-500 text-sm">{form.formState.errors.durationMinutes.message}</p>}
            </div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Coding Challenge</h3>
              <div className="flex gap-2">
                <Input
                  {...form.register("aiTopic")}
                  placeholder="AI Topic (e.g. Binary Search)"
                  className="w-64"
                />
                <Button type="button" variant="outline" onClick={onGenerateAI} disabled={isGenerating}>
                  {isGenerating ? <Loader2 className="animate-spin w-4 h-4" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  Generate with AI
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Challenge Title</Label>
              <Input {...form.register("challengeTitle")} placeholder="Challenge Title" />
               {form.formState.errors.challengeTitle && <p className="text-red-500 text-sm">{form.formState.errors.challengeTitle.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Challenge Description</Label>
              <Textarea {...form.register("challengeDesc")} placeholder="Detailed problem description..." className="min-h-[100px]" />
               {form.formState.errors.challengeDesc && <p className="text-red-500 text-sm">{form.formState.errors.challengeDesc.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Starter Code</Label>
                <Textarea {...form.register("starterCode")} className="font-mono text-sm min-h-[150px]" />
                 {form.formState.errors.starterCode && <p className="text-red-500 text-sm">{form.formState.errors.starterCode.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Test Code (Hidden from user)</Label>
                <Textarea {...form.register("testCode")} className="font-mono text-sm min-h-[150px]" placeholder="// Must print 'PASSED' on success" />
                 {form.formState.errors.testCode && <p className="text-red-500 text-sm">{form.formState.errors.testCode.message}</p>}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
              Create Tournament
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
