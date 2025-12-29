"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// ✅ تأكد من أن هذا الملف موجود في مساره الصحيح
import { EditProfileDialog } from "./edit-profile-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Github, Linkedin, Globe, Mail, Share2, Check, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProfileData {
  id: string; // مهم جداً للروابط
  full_name: string | null;
  avatar_url: string | null;
  role: string | null;
  xp: number | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  email: string | null;
  bio?: string | null;
}

interface PortfolioHeaderProps {
  profile: ProfileData;
  isOwner: boolean; // ✅ هذا المفتاح: true = يظهر التعديل، false = يختفي
}

export function PortfolioHeader({ profile, isOwner }: PortfolioHeaderProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  // حساب المستوى (نفس معادلتك)
  const level = Math.floor((profile.xp || 0) / 500) + 1;

  // دالة المشاركة
  const handleShare = () => {
    // هذا الرابط سيعمل عند أي شخص
    const shareUrl = `${window.location.origin}/portfolio/${profile.id}`;

    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      toast({
        title: "Link Copied! 📋",
        description: "Anyone with this link can view your portfolio.",
        className: "bg-green-600 text-white border-none",
      });
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
      <Card className="overflow-hidden relative group border-none shadow-xl bg-card">

        {/* 1. الخلفية الملونة */}
        <div className="h-32 bg-gradient-to-r from-primary/30 via-accent/20 to-primary/10 relative">

          {/* 🔥🔥🔥 هنا زر التعديل: يظهر فقط إذا كنت أنت المالك 🔥🔥🔥 */}
          {isOwner && (
              <div className="absolute top-4 right-4 z-20">
                {/* تم وضع خلفية بيضاء خفيفة حول الزر ليكون واضحاً */}
                <div className="bg-background/80 backdrop-blur-sm rounded-md shadow-sm">
                  <EditProfileDialog profile={profile} />
                </div>
              </div>
          )}

        </div>

        <CardContent className="relative pb-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">

            {/* 2. الصورة والبيانات الأساسية */}
            <div className="flex items-end gap-4">
              <Avatar className="-mt-12 h-28 w-28 border-4 border-card shadow-lg bg-background">
                <AvatarImage
                    src={profile.avatar_url || "/placeholder.svg?key=xvqrg"}
                    alt="Profile"
                    className="object-cover"
                />
                <AvatarFallback className="text-3xl font-bold">
                  {profile.full_name?.slice(0, 2).toUpperCase() || "ME"}
                </AvatarFallback>
              </Avatar>

              <div className="mb-1">
                <h1 className="text-3xl font-bold text-foreground tracking-tight">
                  {profile.full_name || "Anonymous Developer"}
                </h1>
                <p className="text-muted-foreground font-medium">
                  {profile.role || "Software Developer"}
                </p>

                {/* شريط المستوى والـ XP */}
                <div className="flex items-center gap-3 mt-2">
                <span className="inline-flex items-center rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-bold text-blue-600 ring-1 ring-inset ring-blue-500/20">
                  Level {level}
                </span>
                  <span className="text-xs text-muted-foreground font-mono">
                  {profile.xp || 0} XP
                </span>
                </div>
              </div>
            </div>

            {/* 3. أزرار التواصل والمشاركة */}
            <div className="flex flex-wrap items-center gap-2 mt-4 sm:mt-0">
              {profile.github_url && (
                  <Button variant="outline" size="icon" asChild className="rounded-full">
                    <a href={profile.github_url} target="_blank" rel="noopener noreferrer">
                      <Github className="h-4 w-4" />
                    </a>
                  </Button>
              )}

              {profile.linkedin_url && (
                  <Button variant="outline" size="icon" asChild className="rounded-full">
                    <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer">
                      <Linkedin className="h-4 w-4" />
                    </a>
                  </Button>
              )}

              {profile.website_url && (
                  <Button variant="outline" size="icon" asChild className="rounded-full">
                    <a href={profile.website_url} target="_blank" rel="noopener noreferrer">
                      <Globe className="h-4 w-4" />
                    </a>
                  </Button>
              )}

              {profile.email && (
                  <Button variant="outline" size="icon" asChild className="rounded-full">
                    <a href={`mailto:${profile.email}`}>
                      <Mail className="h-4 w-4" />
                    </a>
                  </Button>
              )}

              {/* زر المشاركة المطور */}
              <Button
                  onClick={handleShare}
                  variant={copied ? "default" : "secondary"}
                  className="ml-2 gap-2 transition-all duration-300 font-semibold shadow-sm"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {copied ? "Copied" : "Share"}
              </Button>
            </div>
          </div>

          {/* 4. البايو (الوصف) */}
          <div className="mt-6 p-4 rounded-lg bg-muted/30 border border-border/50">
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              &ldquo;
              {profile.bio || "Passionate about building clean, accessible web applications. Always learning, always coding!"}
              &rdquo;
            </p>
          </div>
        </CardContent>
      </Card>
  );
}