"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { RealtimeChannel } from "@supabase/supabase-js";
import { formatDistanceToNow } from "date-fns";

// Define the structure of a message with user profile
interface Message {
  id: string;
  created_at: string;
  message: string;
  user_id: string;
  users: {
    name: string;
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
  const bottomRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  // State for typing indicator
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const typingTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const isTypingRef = useRef(false);

  // Effect for fetching messages and setting up realtime subscription
  useEffect(() => {
    if (!courseId || !user) return;

    // 1. Fetch initial messages
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("live_chat_messages")
        .select("id, created_at, message, user_id, users ( name, avatar_url )")
        .eq("course_id", courseId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error fetching chat messages:", error);
      } else {
        setMessages(data || []);
      }
    };

    fetchMessages();

    // 2. Set up realtime subscription
    const channel = supabase.channel(`chat-room:${courseId}`);
    channelRef.current = channel;

    channel
      // 2a. Listen for typing events
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        // Don't show typing indicator for the current user
        if (payload.userId === user?.id) return;

        const { userId, userName } = payload;

        // Add user to typing list and set a timer to remove them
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
          // The payload.new is the inserted row. We need to fetch the profile info.
          const { data: userData, error } = await supabase
            .from("users")
            .select("name, avatar_url")
            .eq("id", payload.new.user_id)
            .single();

          if (error) {
            console.error("Error fetching user info for new message:", error);
            return;
          }

          const newMessage: Message = {
            ...(payload.new as Omit<Message, "users">),
            users: userData,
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
          // Remove the deleted message from the state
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
      // Clear all typing timers on unmount
      Object.values(typingTimers.current).forEach(clearTimeout);
    };
  }, [courseId, user?.id]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !user) return;

    const { error } = await supabase.from("live_chat_messages").insert({
      course_id: courseId,
      user_id: user.id,
      message: inputValue.trim(),
    });

    if (error) {
      console.error("Error sending message:", error);
    } else {
      setInputValue("");
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this message? This action cannot be undone."
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("live_chat_messages")
      .delete()
      .eq("id", messageId);

    if (error) console.error("Error deleting message:", error);
  };

  // Broadcast typing event (throttled)
  const handleTyping = () => {
    if (!channelRef.current || !user || !user.name) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      channelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: user.id, userName: user.name.split(" ")[0] },
      });

      // Allow sending another typing event after 1.5 seconds
      setTimeout(() => {
        isTypingRef.current = false;
      }, 1500);
    }
  };

  const getInitials = (name: string) => {
    return name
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
          {messages.map((msg) => {
            const userName = msg.users?.name || "Anonymous";
            const isCurrentUser = msg.user_id === user?.id;

            return (
              <div
                key={msg.id}
                className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 group"
              >
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarImage
                    src={
                      msg.users?.avatar_url ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${userName}`
                    }
                  />
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">
                    {getInitials(userName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-sm font-medium ${
                        isCurrentUser ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {isCurrentUser ? "You" : userName.split(" ")[0]}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(msg.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-snug">
                    {msg.message}
                  </p>
                </div>
                {isInstructor && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleDeleteMessage(msg.id)}
                    title="Delete message"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border p-3 bg-background">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            placeholder="Send a message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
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
