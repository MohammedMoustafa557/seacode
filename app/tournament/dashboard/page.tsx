"use client";

import { InstructorDashboard } from "@/components/tournament/instructor-dashboard";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <Link href="/tournament">
            <Button variant="ghost" className="gap-2">
                <ChevronLeft className="h-4 w-4" />
                Back to Tournaments
            </Button>
        </Link>
      </div>
      <InstructorDashboard />
    </div>
  );
}
