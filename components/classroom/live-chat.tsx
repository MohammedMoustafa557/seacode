"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Send, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { RealtimeChannel } from "@supabase/supabase-js";
import { formatDistanceToNow } from "date-fns";

// ✅ تحديث الانترفيس ليطابق جدول profiles
interface Message {
  id: string;
  created_at: string;
  message: string;
  user_id: string;
  // هنا التغيير: الربط مع profiles
  user: {
    full_name: string;
    avatar_url: string | null;
  } | null;
}

export function LiveChat({
  courseId,
  isInstructor,
}: {
  courseId: string;
  isInstructor: boolean;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  
  // State for typing indicator
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const typingTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const isTypingRef = useRef(false);

  // Effect for fetching messages and setting up realtime subscription
  useEffect(() => {
    if (!courseId) return;

    // 1. Fetch initial messages
    const fetchMessages = async () => {
      // ✅ التعديل السحري: user:profiles بيعمل Alias عشان نستخدم msg.user بسهولة
      const { data, error } = await supabase
        .from("live_chat_messages")
        .select(`
          id, 
          created_at, 
          message, 
          user_id, 
          user:profiles ( full_name, avatar_url )
        `)
        .eq("course_id", courseId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error fetching chat messages:", error);
      } else {
        setMessages(data as any || []);
      }
      setIsLoading(false);
    };

    fetchMessages();

    // 2. Set up realtime subscription
    const channel = supabase.channel(`chat-room:${courseId}`);
    channelRef.current = channel;

    channel
      // 2a. Listen for typing events
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === user?.id) return;

        const { userId, userName } = payload;

        setTypingUsers((prev) => ({ ...prev, [userId]: userName }));
        if (typingTimers.current[userId])
          clearTimeout(typingTimers.current[userId]);
        
        typingTimers.current[userId] = setTimeout(() => {
          setTypingUsers((prev) => {
            const newTypingUsers = { ...prev };
            delete newTypingUsers[userId];
            return newTypingUsers;
          });
        }, 3000);
      })
      // 2b. Listen for new messages
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "live_chat_messages",
          filter: `course_id=eq.${courseId}`,
        },
        async (payload) => {
          // ✅ بنجيب بيانات البروفايل من الجدول الصح profiles
          const { data: userData } = await supabase
            .from("profiles")
            .select("full_name, avatar_url")
            .eq("id", payload.new.user_id)
            .single();

          const newMessage: Message = {
            id: payload.new.id,
            created_at: payload.new.created_at,
            message: payload.new.message,
            user_id: payload.new.user_id,
            user: userData, // نربط البيانات
          };

          setMessages((currentMessages) => [...currentMessages, newMessage]);
        }
      )
      // 2c. Listen for deleted messages
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "live_chat_messages",
          filter: `course_id=eq.${courseId}`,
        },
        (payload) => {
          setMessages((currentMessages) =>
            currentMessages.filter((msg) => msg.id !== payload.old.id)
          );
        }
      )
      .subscribe();

    // 3. Cleanup on unmount
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      Object.values(typingTimers.current).forEach(clearTimeout);
    };
  }, [courseId, user?.id]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !user) return;

    const msgContent = inputValue.trim();
    setInputValue(""); // Optimistic clear

    const { error } = await supabase.from("live_chat_messages").insert({
      course_id: courseId,
      user_id: user.id,
      message: msgContent,
    });

    if (error) {
      console.error("Error sending message:", error);
      setInputValue(msgContent); // Revert on error
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm("Delete this message?")) return;

    const { error } = await supabase
      .from("live_chat_messages")
      .delete()
      .eq("id", messageId);

    if (error) console.error("Error deleting message:", error);
  };

  const handleTyping = () => {
    if (!channelRef.current || !user || !user.name) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      channelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: user.id, userName: user.name.split(" ")[0] },
      });

      setTimeout(() => {
        isTypingRef.current = false;
      }, 1500);
    }
  };

  const getInitials = (name: string) => {
    return (name || "User")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // Memoized display text for typing users
  const typingDisplay = useMemo(() => {
    const names = Object.values(typingUsers);
    const count = names.length;
    if (count === 0) return null;
    if (count === 1) return `${names[0]} is typing...`;
    if (count === 2) return `${names[0]} and ${names[1]} are typing...`;
    return `${names[0]}, ${names[1]} and ${count - 2} other${
      count - 2 > 1 ? "s are" : " is"
    } typing...`;
  }, [typingUsers]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center h-full bg-background border-t border-border">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col h-full bg-background border-t border-border">
      <div className="flex items-center justify-between border-b border-border px-4 py-2 bg-secondary/10">
        <h3 className="text-sm font-semibold text-foreground">Live Chat</h3>
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          Live
        </span>
      </div>

      <ScrollArea className="flex-1 p-4 h-[200px]">
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-muted-foreground py-10 opacity-70">
              No messages yet. Say hello! 👋
            </div>
          ) : (
            messages.map((msg) => {
              // ✅ استخدام msg.user.full_name الجديد
              const userName = msg.user?.full_name || "Anonymous";
              const isCurrentUser = msg.user_id === user?.id;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 animate-in fade-in slide-in-from-bottom-2 group ${isCurrentUser ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className="h-8 w-8 border border-border mt-1">
                    <AvatarImage
                      src={msg.user?.avatar_url || undefined}
                    />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getInitials(userName)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className={`flex flex-col max-w-[80%] ${isCurrentUser ? "items-end" : "items-start"}`}>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className={`text-xs font-medium ${isCurrentUser ? "text-primary" : "text-foreground"}`}>
                        {isCurrentUser ? "You" : userName.split(" ")[0]}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    
                    <div className={`px-3 py-2 rounded-lg text-sm leading-snug break-words ${
                        isCurrentUser 
                        ? "bg-primary text-primary-foreground rounded-tr-none" 
                        : "bg-muted text-foreground rounded-tl-none"
                    }`}>
                      {msg.message}
                    </div>
                  </div>

                  {isInstructor && !isCurrentUser && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity self-center"
                      onClick={() => handleDeleteMessage(msg.id)}
                      title="Delete message"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              );
            })
          )}
          
          {/* Typing Indicator */}
          {typingDisplay && (
             <div className="text-xs text-muted-foreground italic animate-pulse px-2">
                {typingDisplay}
             </div>
          )}
          
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border p-3 bg-background">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            placeholder="Send a message..."
            value={inputValue}
            onChange={(e) => {
                setInputValue(e.target.value);
                handleTyping();
            }}
            className="flex-1 h-9"
            disabled={!user}
          />
          <Button
            type="submit"
            size="icon"
            className="h-9 w-9"
            disabled={!inputValue.trim() || !user}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}