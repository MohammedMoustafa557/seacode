"use client"

import { useEffect, useRef } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"

interface WorkspaceConsoleProps {
  output: string[]
}

export function WorkspaceConsole({ output }: WorkspaceConsoleProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [output])

  return (
    <ScrollArea className="h-full" ref={scrollRef}>
      <div className="p-3 font-mono text-sm">
        {output.map((line, index) => (
          <div
            key={index}
            className={`py-0.5 ${
              line.startsWith("Error")
                ? "text-destructive"
                : line.startsWith(">")
                  ? "text-muted-foreground"
                  : "text-foreground"
            }`}
          >
            {line}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}
