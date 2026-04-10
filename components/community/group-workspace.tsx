"use client"

import { useState } from "react"
import { Users, LogOut, Send, Bot, Terminal, Code2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"

interface MeetupDetails {
  id: number
  title: string
  attendees: number
  maxAttendees: number
}

interface GroupWorkspaceProps {
  meetup: MeetupDetails
  onExit: () => void
}

export function GroupWorkspace({ meetup, onExit }: GroupWorkspaceProps) {
  const [chatMessage, setChatMessage] = useState("")

  const mockChatMessages = [
    { id: 1, sender: "System", text: "Welcome to the Group Workspace!", isSystem: true },
    { id: 2, sender: "AI Tutor", text: "Hello everyone! Today we will be building a Responsive Navigation Bar. Let me know if you need any hints.", isAi: true },
    { id: 3, sender: "Ahmed", text: "I'll start setting up the HTML structure.", isAi: false },
    { id: 4, sender: "Sara", text: "Great, I'll prepare the base CSS variables.", isAi: false }
  ]

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col bg-[#0a0a0c] text-white rounded-xl overflow-hidden border border-white/5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 bg-[#111115] px-6 py-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{meetup.title}</h2>
          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
            <Users className="h-4 w-4 text-[#a855f7]" />
            <span>{meetup.attendees}/{meetup.maxAttendees} Members Present</span>
          </div>
        </div>
        <Button variant="ghost" onClick={onExit} className="text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-colors">
          <LogOut className="mr-2 h-4 w-4" />
          Exit Workspace
        </Button>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column: Task & Editor */}
        <div className="flex flex-1 flex-col border-r border-white/5">
          {/* Task Area */}
          <div className="border-b border-white/5 bg-[#111115]/50 p-4">
            <div className="flex items-center gap-2 text-[#a855f7] mb-2">
              <Code2 className="h-5 w-5" />
              <h3 className="font-semibold">Today's Challenge</h3>
            </div>
            <p className="text-sm text-gray-300">
              Build a Responsive Navigation Bar using standard HTML/CSS. Ensure it collapses into a hamburger menu on mobile devices.
            </p>
          </div>

          {/* Collaborative Editor (Mock) */}
          <div className="flex-1 relative bg-[#0e0e12] font-mono text-sm overflow-hidden flex flex-col">
            <div className="flex items-center bg-[#18181f] px-4 py-2 border-b border-white/5 text-xs text-gray-400">
              <Terminal className="h-4 w-4 mr-2" />
              index.html
            </div>
            <div className="p-4 flex-1 overflow-auto">
              <pre className="text-gray-300">
<code><span className="text-gray-500">&lt;!DOCTYPE html&gt;</span>
<span className="text-blue-400">&lt;html</span> <span className="text-purple-400">lang</span>=<span className="text-green-400">"en"</span><span className="text-blue-400">&gt;</span>
<span className="text-blue-400">&lt;head&gt;</span>
  <span className="text-blue-400">&lt;meta</span> <span className="text-purple-400">charset</span>=<span className="text-green-400">"UTF-8"</span><span className="text-blue-400">&gt;</span>
  <span className="text-blue-400">&lt;title&gt;</span>Responsive Nav<span className="text-blue-400">&lt;/title&gt;</span>
  <span className="text-blue-400">&lt;link</span> <span className="text-purple-400">rel</span>=<span className="text-green-400">"stylesheet"</span> <span className="text-purple-400">href</span>=<span className="text-green-400">"style.css"</span><span className="text-blue-400">&gt;</span>
<span className="text-blue-400">&lt;/head&gt;</span>
<span className="text-blue-400">&lt;body&gt;</span>
  <span className="text-blue-400">&lt;nav</span> <span className="text-purple-400">class</span>=<span className="text-green-400">"navbar"</span><span className="text-blue-400">&gt;</span>
    <span className="text-gray-500">&lt;!-- Brand --&gt;</span>
    <span className="text-blue-400">&lt;div</span> <span className="text-purple-400">class</span>=<span className="text-green-400">"brand"</span><span className="text-blue-400">&gt;</span>Logo<span className="text-blue-400">&lt;/div&gt;</span>

    <span className="relative">
      <span className="text-gray-500">&lt;!-- Links will go here --&gt;</span>
      {/* Mock Cursor */}
      <div className="absolute top-0 -left-1 h-4 w-[2px] bg-blue-500 animate-pulse"></div>
      <div className="absolute -top-4 -left-1 bg-blue-500 text-white text-[10px] px-1 rounded rounded-bl-none z-10">
        Ahmed
      </div>
    </span>
  <span className="text-blue-400">&lt;/nav&gt;</span>
<span className="text-blue-400">&lt;/body&gt;</span>
<span className="text-blue-400">&lt;/html&gt;</span></code>
              </pre>
            </div>
          </div>
        </div>

        {/* Right Column: Group Chat */}
        <div className="w-80 flex flex-col bg-[#111115]">
          <div className="p-4 border-b border-white/5 font-semibold text-sm">
            Group Discussion
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {mockChatMessages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.isSystem ? 'items-center' : 'items-start'}`}>
                  {msg.isSystem ? (
                    <span className="text-xs text-muted-foreground bg-white/5 px-2 py-1 rounded-full">{msg.text}</span>
                  ) : (
                    <div className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${msg.isAi ? 'bg-[#a855f7]/20 border border-[#a855f7]/30' : 'bg-[#18181f] border border-white/5'}`}>
                      <div className="flex items-center gap-1.5 mb-1">
                        {msg.isAi && <Bot className="h-3 w-3 text-[#a855f7]" />}
                        <span className={`text-xs font-medium ${msg.isAi ? 'text-[#a855f7]' : 'text-gray-400'}`}>
                          {msg.sender}
                        </span>
                      </div>
                      <p className="text-gray-200">{msg.text}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="p-4 border-t border-white/5">
            <div className="relative">
              <Input
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Type a message..."
                className="bg-[#18181f] border-white/10 pr-10 focus-visible:ring-[#a855f7]"
              />
              <Button size="icon" variant="ghost" className="absolute right-1 top-1 h-7 w-7 text-gray-400 hover:text-white">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
