"use client";

import { CodeEditor } from "./CodeEditor";
import { Eye, Lock } from "lucide-react";

export function OpponentEditor({ code }: { code: string }) {
  return (
    <div className="h-full w-full relative group border-l-4 border-l-destructive/50 overflow-hidden rounded-md">
       <div className="absolute top-0 right-0 z-10 bg-destructive text-destructive-foreground text-xs px-3 py-1 rounded-bl-lg font-bold shadow-md flex items-center gap-1 pointer-events-none">
         <Eye className="w-3 h-3" /> OPPONENT VIEW <Lock className="w-3 h-3 ml-1" />
       </div>
       {/* Small overlay to slightly dim or differentiate */}
       <div className="absolute inset-0 bg-destructive/5 pointer-events-none z-0 mix-blend-multiply" />
       <CodeEditor code={code} readOnly={true} />
    </div>
  );
}
