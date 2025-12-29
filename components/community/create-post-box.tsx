"use client";

import { useState, useRef } from "react";
import { Image as ImageIcon, Video, Code2, Loader2, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createStreamUploadSignature } from "@/lib/bunny";
import { createPost } from "@/actions/community";
import { useToast } from "@/hooks/use-toast";

export function CreatePostBox({ user, onPostCreated }: { user: any, onPostCreated?: () => void }) {
    const [content, setContent] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<"image" | "video" | "none">("none");

    // Code Snippet State
    const [codeSnippet, setCodeSnippet] = useState("");
    const [codeLang, setCodeLang] = useState("javascript");
    const [showCodeDialog, setShowCodeDialog] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    // معالجة اختيار الملف
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type.startsWith("image/")) {
            setMediaType("image");
            setMediaPreview(URL.createObjectURL(file));
        } else if (file.type.startsWith("video/")) {
            setMediaType("video");
            setMediaPreview(URL.createObjectURL(file));
        }
        setMediaFile(file);
    };

    // دالة الرفع الأساسية
    const handleSubmit = async () => {
        if (!content.trim() && !mediaFile && !codeSnippet) return;
        setIsLoading(true);

        try {
            let finalMediaUrl = "";

            // 1. لو فيه فيديو -> ارفعه لـ Bunny Stream Direct Upload
            if (mediaType === "video" && mediaFile) {
                toast({ title: "Uploading Video...", description: "Please wait while we process your video." });

                // أطلب إذن الرفع من السيرفر
                const signature = await createStreamUploadSignature();
                if (!signature) throw new Error("Failed to init upload");

                // ارفع الملف مباشرة لـ Bunny
                const uploadResponse = await fetch(signature.uploadUrl, {
                    method: "PUT",
                    headers: {
                        AuthorizationSignature: signature.authorizationSignature,
                        AuthorizationExpire: signature.expirationTime.toString(),
                        VideoId: signature.videoId,
                        LibraryId: signature.libraryId,
                    },
                    body: mediaFile,
                });

                if (!uploadResponse.ok) throw new Error("Bunny Upload Failed");

                // رابط التشغيل (Embed URL)
                finalMediaUrl = `https://iframe.mediadelivery.net/embed/${signature.libraryId}/${signature.videoId}`;
            }

            // 2. تجميع البيانات للسيرفر
            const formData = new FormData();
            formData.append("content", content);
            if (mediaType === "video") formData.append("mediaUrl", finalMediaUrl);

            // ✅ التعديل هنا: تفعيل إرسال الصورة للسيرفر
            if (mediaType === "image" && mediaFile) {
                formData.append("imageFile", mediaFile);
            }

            formData.append("mediaType", mediaType);
            if (codeSnippet) {
                formData.append("codeSnippet", codeSnippet);
                formData.append("codeLanguage", codeLang);
            }

            // 3. إرسال للـ Backend
            await createPost(formData);

            // 4. إعادة تهيئة الحقول (Reset)
            setContent("");
            setMediaFile(null);
            setMediaPreview(null);
            setMediaType("none");
            setCodeSnippet("");

            toast({ title: "Posted!", description: "Your post is live now." });

            // 5. تحديث الـ Feed فوراً
            if (onPostCreated) {
                onPostCreated();
            }

        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Failed to create post.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="mb-6 border-border/60 shadow-sm">
            <CardContent className="pt-6">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={user?.avatar_url} />
                        <AvatarFallback>{user?.full_name?.[0] || "U"}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 space-y-3">
                        <Textarea
                            placeholder="Share something with the community... (Ask a question, share a tip)"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            className="min-h-[80px] resize-none bg-muted/30 border-muted focus-visible:ring-primary"
                        />

                        {/* Media Preview */}
                        {mediaPreview && (
                            <div className="relative rounded-lg overflow-hidden border border-border bg-black/5 w-fit max-w-[300px]">
                                <Button
                                    size="icon" variant="destructive"
                                    className="absolute top-1 right-1 h-6 w-6 rounded-full"
                                    onClick={() => { setMediaFile(null); setMediaPreview(null); setMediaType("none"); }}
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                                {mediaType === "image" ? (
                                    <img src={mediaPreview} alt="Preview" className="max-h-[200px] object-cover" />
                                ) : (
                                    <video src={mediaPreview} className="max-h-[200px]" controls />
                                )}
                            </div>
                        )}

                        {/* Code Preview Badge */}
                        {codeSnippet && (
                            <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-md border border-dashed border-border text-xs">
                                <Code2 className="h-4 w-4 text-blue-500" />
                                <span>Snippet attached ({codeLang})</span>
                                <Button variant="ghost" size="sm" className="h-5 w-5 p-0 ml-auto" onClick={() => setCodeSnippet("")}>
                                    <X className="h-3 w-3" />
                                </Button>
                            </div>
                        )}

                        <div className="flex items-center justify-between pt-2">
                            <div className="flex gap-2">
                                <input
                                    type="file" ref={fileInputRef} className="hidden"
                                    accept="image/*,video/*"
                                    onChange={handleFileSelect}
                                />

                                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary" onClick={() => fileInputRef.current?.click()}>
                                    <ImageIcon className="mr-2 h-4 w-4" /> Media
                                </Button>

                                <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-blue-500">
                                            <Code2 className="mr-2 h-4 w-4" /> Code
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[600px]">
                                        <DialogHeader>
                                            <DialogTitle>Add Code Snippet</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4 py-2">
                                            <Select value={codeLang} onValueChange={setCodeLang}>
                                                <SelectTrigger><SelectValue placeholder="Language" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="javascript">JavaScript</SelectItem>
                                                    <SelectItem value="python">Python</SelectItem>
                                                    <SelectItem value="css">CSS</SelectItem>
                                                    <SelectItem value="html">HTML</SelectItem>
                                                    <SelectItem value="typescript">TypeScript</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <Textarea
                                                placeholder="Paste your code here..."
                                                className="font-mono min-h-[200px]"
                                                value={codeSnippet}
                                                onChange={(e) => setCodeSnippet(e.target.value)}
                                            />
                                            <Button onClick={() => setShowCodeDialog(false)} className="w-full">Attach Code</Button>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </div>

                            <Button disabled={isLoading || (!content && !mediaFile && !codeSnippet)} onClick={handleSubmit}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {isLoading ? "Posting..." : "Post"}
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}