"use client"

import { useEffect, useRef, useState } from "react"
import { Send, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { supabase } from "@/lib/supabase"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Message {
    id: string
    room_id: string
    user_id: string
    username: string
    text: string
    created_at: string
    is_read: boolean
}

interface WorkspaceChatProps {
    roomId: string
    username: string
    userId: string
    onNewMessage?: () => void
}

export function WorkspaceChat({
                                  roomId,
                                  username,
                                  userId,
                                  onNewMessage,
                              }: WorkspaceChatProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [newMessage, setNewMessage] = useState("")
    const scrollRef = useRef<HTMLDivElement>(null)

    const onNewMessageRef = useRef(onNewMessage)
    useEffect(() => {
        onNewMessageRef.current = onNewMessage
    }, [onNewMessage])

    /* =========================
        1️⃣ تحميل الرسائل القديمة
     ========================= */
    useEffect(() => {
        // ✅ الشرط الجديد: لا تنفذ شيئاً إذا لم يكن هناك userId
        if (!userId || !roomId) return

        const loadMessages = async () => {
            const { data } = await supabase
                .from("messages")
                .select("*")
                .eq("room_id", roomId)
                .order("created_at")

            setMessages(data || [])

            // ✅ تعليم الرسائل كمقروءة (لن يعمل إلا إذا كان userId صحيحاً)
            await supabase
                .from("messages")
                .update({ is_read: true })
                .eq("room_id", roomId)
                .neq("user_id", userId)
        }

        loadMessages()
    }, [roomId, userId]) // سيعاد تشغيله تلقائياً بمجرد وصول الـ userId

    /* =========================
        2️⃣ Realtime INSERT
     ========================= */
    useEffect(() => {
        if (!roomId) return

        const channel = supabase
            .channel(`room-${roomId}`)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                    filter: `room_id=eq.${roomId}`,
                },
                (payload) => {
                    const message = payload.new as Message

                    setMessages((prev) => [...prev, message])

                    // تنبيه بوجود رسالة جديدة
                    if (message.user_id !== userId) {
                        onNewMessageRef.current?.()
                    }

                    setTimeout(() => {
                        scrollRef.current?.scrollIntoView({ behavior: "smooth" })
                    }, 100)
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [roomId, userId])

    /* =========================
        3️⃣ إرسال رسالة
     ========================= */
    const handleSendMessage = async () => {
        if (!newMessage.trim() || !userId) return

        await supabase.from("messages").insert({
            room_id: roomId,
            user_id: userId,
            username,
            text: newMessage.trim(),
        })

        setNewMessage("")
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") handleSendMessage()
    }

    /* =========================
        UI
     ========================= */
    return (
        <div className="flex flex-col h-full bg-card/30 w-80">
            {/* Header */}
            <div className="p-3 border-b border-border flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">Live Chat</span>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center text-xs text-muted-foreground mt-10">
                            No messages yet 👋
                        </div>
                    )}

                    {messages.map((msg) => {
                        const isMe = msg.user_id === userId

                        return (
                            <div
                                key={msg.id}
                                className={`flex gap-2 ${
                                    isMe ? "flex-row-reverse" : "flex-row"
                                }`}
                            >
                                <Avatar className="h-8 w-8 border border-border">
                                    <AvatarImage
                                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${msg.username}`}
                                    />
                                    <AvatarFallback>
                                        {msg.username?.[0]}
                                    </AvatarFallback>
                                </Avatar>

                                <div
                                    className={`flex flex-col max-w-[80%] ${
                                        isMe ? "items-end" : "items-start"
                                    }`}
                                >
                  <span className="text-[10px] text-muted-foreground mb-1">
                    {msg.username}
                  </span>

                                    <div
                                        className={`rounded-lg px-3 py-2 text-sm break-words ${
                                            isMe
                                                ? "bg-primary text-primary-foreground rounded-tr-none"
                                                : "bg-secondary text-secondary-foreground rounded-tl-none"
                                        }`}
                                    >
                                        {msg.text}
                                    </div>

                                    <span className="text-[9px] text-muted-foreground mt-1">
                    {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                    })}
                  </span>
                                </div>
                            </div>
                        )
                    })}
                    <div ref={scrollRef} />
                </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="p-3 border-t border-border bg-background/50">
                <div className="flex gap-2">
                    <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a message..."
                        className="h-9 text-sm"
                        disabled={!userId} // تعطيل الكتابة حتى يتم التحميل
                    />
                    <Button size="icon" className="h-9 w-9" onClick={handleSendMessage} disabled={!userId}>
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    )
}