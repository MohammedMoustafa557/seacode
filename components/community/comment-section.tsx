"use client";

import { useEffect, useState } from "react";
// ... (باقي الـ imports زي ما هي)
import { createClient } from "@/utils/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2 } from "lucide-react";
import { addComment, getComments } from "@/actions/community";
import { useToast } from "@/hooks/use-toast";

// ✅ 1. ضيفنا currentUserName هنا
export function CommentSection({ postId, currentUserAvatar, currentUserName }: { postId: string, currentUserAvatar?: string, currentUserName?: string }) {
    // ... (نفس الـ state والـ useEffect القديم زي ما هو)
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState("");
    const [loading, setLoading] = useState(false);
    const supabase = createClient();
    const { toast } = useToast();

    // ... (انسخ الـ useEffect زي ما هو من غير تغيير)
    useEffect(() => {
        getComments(postId).then((data) => setComments(data));

        const channel = supabase
            .channel(`comments-${postId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'community_comments',
                    filter: `post_id=eq.${postId}`
                },
                async (payload) => {
                    const { data: { user } } = await supabase.auth.getUser();
                    if (payload.new.user_id === user?.id) return;

                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('full_name, avatar_url')
                        .eq('id', payload.new.user_id)
                        .maybeSingle();

                    const newCommentWithProfile = {
                        ...payload.new,
                        profiles: profile || { full_name: "User", avatar_url: null }
                    };

                    setComments((prev) => [...prev, newCommentWithProfile]);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [postId, supabase]);

    const handleSend = async () => {
        if (!newComment.trim()) return;

        const commentText = newComment;
        setNewComment("");
        setLoading(true);

        // ✅ 2. هنا التعديل المهم! بنستخدم الاسم الحقيقي بدل "Me"
        const tempId = Math.random().toString();
        const optimisticComment = {
            id: tempId,
            content: commentText,
            user_id: "me",
            profiles: {
                full_name: currentUserName || "Me", // <-- الاسم الحقيقي هنا
                avatar_url: currentUserAvatar
            }
        };

        setComments((prev) => [...prev, optimisticComment]);

        const result = await addComment(postId, commentText);

        if (result?.error) {
            setComments((prev) => prev.filter(c => c.id !== tempId));
            setNewComment(commentText);
            toast({ title: "Failed", description: "Could not post comment.", variant: "destructive" });
        }

        setLoading(false);
    };

    return (
        // ... (نفس الـ JSX بالظبط مفيش تغيير)
        <div className="pt-4 border-t border-border mt-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {comments.length === 0 ? (
                    <p className="text-center text-muted-foreground text-xs py-4">
                        No comments yet. Be the first! 💭
                    </p>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3 text-sm group">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={comment.profiles?.avatar_url} />
                                <AvatarFallback>ME</AvatarFallback>
                            </Avatar>
                            <div className="bg-muted/40 p-3 rounded-lg rounded-tl-none flex-1">
                                <span className="font-semibold text-xs block mb-1 text-primary">
                                    {comment.profiles?.full_name || "Unknown"}
                                </span>
                                <p className="text-foreground/90 text-xs sm:text-sm whitespace-pre-wrap">
                                    {comment.content}
                                </p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="flex gap-2 items-center">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={currentUserAvatar} />
                    <AvatarFallback>ME</AvatarFallback>
                </Avatar>
                <div className="relative flex-1">
                    <Input
                        placeholder="Write a comment..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        className="pr-10 h-9 text-sm"
                        disabled={loading}
                    />
                    <Button
                        size="icon"
                        variant="ghost"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-primary"
                        onClick={handleSend}
                        disabled={loading || !newComment.trim()}
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                </div>
            </div>
        </div>
    );
}