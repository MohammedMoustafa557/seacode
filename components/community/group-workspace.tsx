"use client"

import { useState, useEffect, useRef } from "react"
import { Users, LogOut, Send, Bot, Code2, Menu, Activity } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface MeetupDetails {
  id: string
  title: string
  attendees: number
  max_attendees: number
}

interface GroupWorkspaceProps {
  meetup: MeetupDetails
  onExit: () => void
}

interface Message {
  id: string
  meetup_id: string
  user_id: string
  content: string
  created_at: string
  isAi?: boolean
  sender?: string
}

const isValidUUID = (uuid: string) => {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regex.test(uuid);
};

export function GroupWorkspace({ meetup, onExit }: GroupWorkspaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [chatInput, setChatInput] = useState("")
  const [code, setCode] = useState("<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <title>Responsive Nav</title>\n</head>\n<body>\n  <nav class=\"navbar\">\n    <div class=\"brand\">Logo</div>\n  </nav>\n</body>\n</html>")
  const [activeUsers, setActiveUsers] = useState<any[]>([])
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>("")
  const [currentUserName, setCurrentUserName] = useState<string>("Guest")
  const [isJoined, setIsJoined] = useState(false)
  const [xpAwarded, setXpAwarded] = useState(false)

  const supabase = createClient()
  const channelRef = useRef<any>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setCurrentUserId(user.id)
        setCurrentUserName(user.user_metadata?.name || user.email?.split('@')[0] || "User")
      }

      if (isValidUUID(meetup.id)) {
        if (user) {
          // Check Presence First
          const { data: attendeeRecord } = await supabase
            .from('meetup_attendees')
            .select('status, xp_awarded')
            .eq('user_id', user.id)
            .eq('meetup_id', meetup.id)
            .single()

          if (attendeeRecord) {
            setIsJoined(true)
            setXpAwarded(attendeeRecord.xp_awarded)
          }
        }

        // Fetch existing messages
        const { data: existingMessages } = await supabase
          .from('meetup_messages')
          .select('*')
          .eq('meetup_id', meetup.id)
          .order('created_at', { ascending: true })

        if (existingMessages && existingMessages.length > 0) {
          setMessages(existingMessages)
        } else {
          setMessages([
            { id: 'sys1', meetup_id: meetup.id, user_id: 'system', content: 'Welcome to the Group Workspace!', created_at: new Date().toISOString(), isAi: true, sender: 'System' },
            { id: 'ai1', meetup_id: meetup.id, user_id: 'ai', content: 'Hello! I am your AI Tutor. Mention @ai if you need help.', created_at: new Date().toISOString(), isAi: true, sender: 'AI Tutor' }
          ])
        }
      } else {
        // Fallback for mock non-uuid data
        setMessages([
          { id: 'sys1', meetup_id: meetup.id, user_id: 'system', content: 'Welcome to the Group Workspace (Mock)!', created_at: new Date().toISOString(), isAi: true, sender: 'System' },
        ])
      }

      // Setup Realtime Channel
      const room = supabase.channel(`workspace:${meetup.id}`, {
        config: {
          presence: { key: user?.id || 'guest-' + Math.random() },
          broadcast: { self: true }
        }
      })

      channelRef.current = room

      room
        .on('presence', { event: 'sync' }, () => {
          const state = room.presenceState()
          const users = Object.values(state).flat()
          setActiveUsers(users)
        })
        .on('broadcast', { event: 'code-update' }, ({ payload }) => {
          if (payload.userId !== currentUserId) {
            setCode(payload.code)

            // Handle typing indicator
            if (!typingUsers.includes(payload.userName)) {
              setTypingUsers(prev => [...prev, payload.userName])
            }
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
            typingTimeoutRef.current = setTimeout(() => {
              setTypingUsers([])
            }, 1500)
          }
        })
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'meetup_messages',
          filter: `meetup_id=eq.${meetup.id}`
        }, (payload) => {
          setMessages(prev => [...prev, payload.new as Message])
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await room.track({
              user_id: user?.id,
              name: user?.user_metadata?.name || user?.email?.split('@')[0] || "Guest",
              online_at: new Date().toISOString()
            })
          }
        })
    }

    init()

    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe()
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    }
  }, [meetup.id, currentUserId])

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newCode = e.target.value
    setCode(newCode)

    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'code-update',
        payload: { code: newCode, userId: currentUserId, userName: currentUserName }
      })
    }
  }

  const sendMessage = async () => {
    if (!chatInput.trim() || !currentUserId) return

    const newMsg = chatInput
    setChatInput("")

    // Optimistic UI update could go here if not relying solely on DB subscription
    // But since we have realtime postgres_changes, we just insert.

    if (isValidUUID(meetup.id)) {
      const { error } = await supabase
        .from('meetup_messages')
        .insert({
          meetup_id: meetup.id,
          user_id: currentUserId,
          content: newMsg
        })

      if (error) {
        toast.error("Failed to send message")
        console.error('Chat Error:', error.message)
      }
    } else {
      // Mock insert for non-UUIDs
      setMessages(prev => [...prev, {
        id: 'mock-' + Date.now(),
        meetup_id: meetup.id,
        user_id: currentUserId,
        content: newMsg,
        created_at: new Date().toISOString()
      }])
    }

    // AI Tutor mock trigger
    if (newMsg.includes("@ai")) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: 'ai-' + Date.now(),
          meetup_id: meetup.id,
          user_id: 'ai',
          content: "I see you mentioned me! How can I help you with the navigation bar?",
          created_at: new Date().toISOString(),
          isAi: true,
          sender: 'AI Tutor'
        }])
      }, 1000)
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col bg-[#0a0a0c] text-white rounded-xl overflow-hidden border border-white/5 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 bg-[#111115] px-6 py-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{meetup.title}</h2>
          <div className="flex items-center gap-4 mt-1">
            <div className="flex items-center gap-1.5 text-sm text-gray-400">
              <Activity className="h-4 w-4 text-green-500 animate-pulse" />
              <span>{activeUsers.length} Active Now</span>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-gray-400">
              <Users className="h-4 w-4 text-[#a855f7]" />
              <span>{meetup.attendees}/{meetup.max_attendees} Total Joined</span>
            </div>
          </div>
        </div>
        <Button variant="ghost" onClick={onExit} className="text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-colors">
          <LogOut className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">Exit Workspace</span>
        </Button>
      </div>

      {/* Desktop Layout (3-column) vs Mobile Layout (Tabs) */}

      {/* Desktop View */}
      <div className="hidden lg:flex flex-1 overflow-hidden">
        {/* Left: Task Panel */}
        <div className="w-1/4 border-r border-white/5 bg-[#0e0e12] flex flex-col">
          <div className="p-4 border-b border-white/5 flex items-center gap-2 text-[#a855f7] bg-white/[0.02]">
            <Activity className="h-5 w-5" />
            <h3 className="font-semibold">Current Goal</h3>
          </div>
          <div className="p-4">
            <h4 className="font-medium text-white mb-2">Build a Responsive Navigation Bar</h4>
            <p className="text-sm text-gray-400 leading-relaxed">
              Use standard HTML/CSS to build the navbar. Ensure it collapses into a hamburger menu on devices smaller than 768px. Collaborate in the editor!
            </p>
          </div>
        </div>

        {/* Center: Collaborative Editor */}
        <div className="flex-1 flex flex-col bg-[#0e0e12] relative border-r border-white/5">
          <div className="flex items-center justify-between bg-[#18181f] px-4 py-2 border-b border-white/5 text-xs text-gray-400">
            <div className="flex items-center">
              <Code2 className="h-4 w-4 mr-2" />
              index.html
            </div>
            {typingUsers.length > 0 && (
              <span className="text-[#a855f7] animate-pulse">
                {typingUsers.join(", ")} {typingUsers.length > 1 ? "are" : "is"} typing...
              </span>
            )}
          </div>
          <textarea
            value={code}
            onChange={handleCodeChange}
            className="flex-1 w-full bg-transparent p-4 font-mono text-sm text-gray-300 resize-none outline-none focus:ring-0"
            spellCheck="false"
          />
        </div>

        {/* Right: Sidebar Chat */}
        <div className="w-80 flex flex-col bg-[#111115]">
          <div className="p-4 border-b border-white/5 font-semibold text-sm flex items-center gap-2">
            <Users className="h-4 w-4" />
            Live Chat
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.user_id === 'system' ? 'items-center' : 'items-start'}`}>
                  {msg.user_id === 'system' ? (
                    <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-1 rounded-full uppercase tracking-wider">{msg.content}</span>
                  ) : (
                    <div className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${(msg.isAi || msg.user_id === 'ai') ? 'bg-[#a855f7]/10 border border-[#a855f7]/20' : 'bg-[#18181f] border border-white/5'}`}>
                      <div className="flex items-center gap-1.5 mb-1">
                        {(msg.isAi || msg.user_id === 'ai') && <Bot className="h-3 w-3 text-[#a855f7]" />}
                        <span className={`text-[11px] font-medium ${(msg.isAi || msg.user_id === 'ai') ? 'text-[#a855f7]' : 'text-gray-400'}`}>
                          {msg.sender || (msg.user_id === currentUserId ? 'You' : msg.user_id.substring(0,6))}
                        </span>
                      </div>
                      <p className="text-gray-200 leading-snug">{msg.content}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="p-4 border-t border-white/5 bg-[#0e0e12]">
            <div className="relative">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Message... (@ai for help)"
                className="bg-[#18181f] border-white/10 pr-10 focus-visible:ring-[#a855f7] text-sm h-9"
              />
              <Button size="icon" variant="ghost" onClick={sendMessage} className="absolute right-1 top-1 h-7 w-7 text-gray-400 hover:text-white">
                <Send className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile/Tablet View (Tabbed) */}
      <div className="flex-1 lg:hidden flex flex-col bg-[#0e0e12]">
        <Tabs defaultValue="code" className="flex-1 flex flex-col">
          <TabsList className="w-full justify-start rounded-none border-b border-white/5 bg-[#111115] p-0 h-12">
            <TabsTrigger value="task" className="flex-1 rounded-none data-[state=active]:bg-[#0e0e12] data-[state=active]:text-[#a855f7] data-[state=active]:border-b-2 data-[state=active]:border-[#a855f7]">
              <Activity className="h-4 w-4 mr-2" /> Task
            </TabsTrigger>
            <TabsTrigger value="code" className="flex-1 rounded-none data-[state=active]:bg-[#0e0e12] data-[state=active]:text-[#a855f7] data-[state=active]:border-b-2 data-[state=active]:border-[#a855f7]">
              <Code2 className="h-4 w-4 mr-2" /> Editor
            </TabsTrigger>
            <TabsTrigger value="chat" className="flex-1 rounded-none data-[state=active]:bg-[#0e0e12] data-[state=active]:text-[#a855f7] data-[state=active]:border-b-2 data-[state=active]:border-[#a855f7]">
              <Users className="h-4 w-4 mr-2" /> Chat
            </TabsTrigger>
          </TabsList>

          <TabsContent value="task" className="flex-1 p-4 m-0 data-[state=active]:flex flex-col">
            <h4 className="font-medium text-white mb-2">Build a Responsive Navigation Bar</h4>
            <p className="text-sm text-gray-400 leading-relaxed">
              Use standard HTML/CSS to build the navbar. Ensure it collapses into a hamburger menu on devices smaller than 768px.
            </p>
          </TabsContent>

          <TabsContent value="code" className="flex-1 m-0 data-[state=active]:flex flex-col relative">
            {typingUsers.length > 0 && (
              <div className="absolute top-2 right-2 bg-[#a855f7] text-white text-[10px] px-2 py-1 rounded animate-pulse z-10">
                {typingUsers.join(", ")} typing...
              </div>
            )}
            <textarea
              value={code}
              onChange={handleCodeChange}
              className="flex-1 w-full bg-transparent p-4 font-mono text-sm text-gray-300 resize-none outline-none focus:ring-0"
              spellCheck="false"
            />
          </TabsContent>

          <TabsContent value="chat" className="flex-1 m-0 data-[state=active]:flex flex-col bg-[#111115]">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex flex-col ${msg.user_id === 'system' ? 'items-center' : 'items-start'}`}>
                    {msg.user_id === 'system' ? (
                      <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-1 rounded-full uppercase tracking-wider">{msg.content}</span>
                    ) : (
                      <div className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${(msg.isAi || msg.user_id === 'ai') ? 'bg-[#a855f7]/10 border border-[#a855f7]/20' : 'bg-[#18181f] border border-white/5'}`}>
                        <div className="flex items-center gap-1.5 mb-1">
                          {(msg.isAi || msg.user_id === 'ai') && <Bot className="h-3 w-3 text-[#a855f7]" />}
                          <span className={`text-[11px] font-medium ${(msg.isAi || msg.user_id === 'ai') ? 'text-[#a855f7]' : 'text-gray-400'}`}>
                            {msg.sender || (msg.user_id === currentUserId ? 'You' : msg.user_id.substring(0,6))}
                          </span>
                        </div>
                        <p className="text-gray-200 leading-snug">{msg.content}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="p-4 border-t border-white/5 bg-[#0e0e12]">
              <div className="relative">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Message... (@ai for help)"
                  className="bg-[#18181f] border-white/10 pr-10 focus-visible:ring-[#a855f7] text-sm h-9"
                />
                <Button size="icon" variant="ghost" onClick={sendMessage} className="absolute right-1 top-1 h-7 w-7 text-gray-400 hover:text-white">
                  <Send className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
