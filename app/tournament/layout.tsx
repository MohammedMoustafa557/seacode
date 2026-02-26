import React from "react";
import { notFound } from "next/navigation";

export default function TournamentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isEnabled = process.env.NEXT_PUBLIC_ENABLE_TOURNAMENTS === "true";

  if (!isEnabled) {
    return notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      {children}
    </div>
  );
}
