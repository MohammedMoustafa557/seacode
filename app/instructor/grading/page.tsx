"use client";

import { GlobalGradingView } from "@/components/instructor/global-grading-view";
import { Separator } from "@/components/ui/separator";

export default function GradingPage() {
    return (
        <div className="container max-w-6xl py-10 mx-auto space-y-8">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Grading Center</h1>
                <p className="text-muted-foreground">
                    Review pending submissions from all your courses in one place.
                </p>
            </div>
            <Separator />

            {/* استدعاء المكون الذي أنشأناه */}
            <GlobalGradingView />
        </div>
    );
}