"use client";

import { useState } from "react";
import { Heart, MessageCircle, Share2, MoreHorizontal, Copy, Check, Bookmark } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { toggleLike } from "@/actions/community";
import { cn } from "@/lib/utils";
import { CommentSection } from "./comment-section";

export function PostCard({
                             post,
                             currentUserId,
                             currentUserAvatar,
                             currentUserName
                         }: {
    post: any;
    currentUserId: string,
    currentUserAvatar?: string,
    currentUserName?: string
}) {
    const [isLiked, setIsLiked] = useState(post.isLiked);
    const [likesCount, setLikesCount] = useState(post.likesCount);
    const [copied, setCopied] = useState(false);
    const [showComments, setShowComments] = useState(false);

    // Optimistic Like Handler
    const handleLike = async () => {
        const newStatus = !isLiked;
        setIsLiked(newStatus);
        setLikesCount((prev: number) => (newStatus ? prev + 1 : prev - 1));
        await toggleLike(post.id);
    };

    const copyCode = () => {
        if (post.code_snippet) {
            navigator.clipboard.writeText(post.code_snippet);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <div className="group relative">
            {/* الخلفية الديكورية الناعمة خلف الكارت (Neon Glow Effect) */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500/20 to-purple-600/20 rounded-[2rem] opacity-0 group-hover:opacity-100 transition duration-500 blur-xl"></div>

            <Card className="glass-card overflow-hidden border-none transition-all hover:border-primary/50 relative z-10">
                {/* Header */}
                <CardHeader className="pb-2 pt-6 px-6">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                            {/* Avatar with Ring */}
                            <div className="relative">
                                <Avatar className="h-12 w-12 border-2 border-white dark:border-zinc-800 shadow-sm ring-2 ring-primary/20">
                                    <AvatarImage src={post.profiles?.avatar_url || "/placeholder-user.jpg"} className="object-cover" />
                                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                        {post.profiles?.full_name?.substring(0, 2).toUpperCase() || "US"}
                                    </AvatarFallback>
                                </Avatar>
                                {/* Role Badge floating */}
                                {post.profiles?.role === "instructor" && (
                                    <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[8px] text-white ring-2 ring-white dark:ring-zinc-900">
                                        ✓
                                    </span>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-base text-foreground/90">
                                        {post.profiles?.full_name || "Unknown User"}
                                    </h3>
                                    <Badge variant="secondary" className="rounded-full px-2 py-0 h-5 text-[10px] bg-secondary text-secondary-foreground hover:bg-secondary/80">
                                        {post.profiles?.role || "Student"}
                                    </Badge>
                                </div>
                                <span className="text-xs font-medium text-muted-foreground">
                                    {new Date(post.created_at).toLocaleDateString("en-US", { month: 'short', day: 'numeric' })} • {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>

                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/50">
                            <MoreHorizontal className="h-5 w-5" />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="px-6 pb-6 space-y-5">
                    {/* 1. نص البوست */}
                    <p className="text-[15px] leading-relaxed text-foreground/80 whitespace-pre-wrap font-normal">
                        {post.content}
                    </p>

                    {/* 2. عرض الكود (بتصميم دائري ناعم) */}
                    {post.code_snippet && (
                        <div className="overflow-hidden rounded-2xl bg-[#0d1117] shadow-inner border border-white/5">
                            <div className="flex items-center justify-between bg-white/5 px-4 py-2 border-b border-white/5">
                                <span className="text-xs font-medium text-gray-400 font-mono">{post.code_language || "javascript"}</span>
                                <Button variant="ghost" size="sm" className="h-7 rounded-full text-xs text-gray-400 hover:text-white hover:bg-white/10" onClick={copyCode}>
                                    {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-green-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                                    {copied ? "Copied" : "Copy"}
                                </Button>
                            </div>
                            <SyntaxHighlighter
                                language={post.code_language || "javascript"}
                                style={vscDarkPlus}
                                customStyle={{ margin: 0, padding: "1.25rem", fontSize: "0.9rem", lineHeight: "1.5", background: "transparent" }}
                                showLineNumbers={true}
                            >
                                {post.code_snippet}
                            </SyntaxHighlighter>
                        </div>
                    )}

                    {/* 3. عرض الميديا */}
                    {post.media_url && post.media_type === "image" && (
                        <div className="rounded-2xl overflow-hidden shadow-lg border border-white/5">
                            <img src={post.media_url} alt="Post media" className="w-full h-auto object-cover max-h-[500px]" />
                        </div>
                    )}

                    {post.media_url && post.media_type === "video" && (
                        <div className="rounded-2xl overflow-hidden bg-black aspect-video shadow-lg border border-white/5">
                            <iframe
                                src={post.media_url}
                                className="w-full h-full"
                                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                                allowFullScreen={true}
                            />
                        </div>
                    )}

                    {/* 4. أزرار التفاعل (Capsule Style) */}
                    <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                            {/* Like Button */}
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "h-10 px-4 rounded-full transition-all duration-300 border border-transparent",
                                    isLiked
                                        ? "text-red-500 bg-red-500/10 border-red-500/20 neon-pink"
                                        : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                                )}
                                onClick={handleLike}
                            >
                                <Heart className={cn("mr-2 h-5 w-5", isLiked && "fill-current")} />
                                <span className="font-medium">{likesCount}</span>
                            </Button>

                            {/* Comment Button */}
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-10 px-4 rounded-full text-muted-foreground hover:bg-blue-500/10 hover:text-blue-400 hover:border-blue-500/20 border border-transparent transition-all duration-300"
                                onClick={() => setShowComments(!showComments)}
                            >
                                <MessageCircle className="mr-2 h-5 w-5" />
                                <span className="font-medium">{post.commentsCount}</span>
                            </Button>
                        </div>

                        {/* Share & Save */}
                        <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors">
                                <Share2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors">
                                <Bookmark className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    {/* قسم الكومنتات */}
                    {showComments && (
                        <div className="pt-2">
                            <CommentSection
                                postId={post.id}
                                currentUserAvatar={currentUserAvatar}
                                currentUserName={currentUserName}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}