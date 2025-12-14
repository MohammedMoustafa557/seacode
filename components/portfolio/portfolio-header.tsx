import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { EditProfileDialog } from "./edit-profile-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Github, Linkedin, Globe, Mail, Share2 } from "lucide-react"

// تعريف شكل البيانات المتوقعة
interface ProfileData {
  full_name: string | null
  avatar_url: string | null
  role: string | null
  xp: number | null
  github_url: string | null
  linkedin_url: string | null
  website_url: string | null
  email: string | null
  bio?: string | null
}

export function PortfolioHeader({ profile }: { profile: ProfileData }) {
  // حساب المستوى
  const level = Math.floor((profile.xp || 0) / 500) + 1;

  return (
    <Card className="overflow-hidden relative group"> 
      {/* الخلفية */}
      <div className="h-32 bg-gradient-to-r from-primary/30 via-accent/20 to-primary/10" />

      {/* زر التعديل يظهر أعلى الكارد */}
      <EditProfileDialog profile={profile} />

      <CardContent className="relative pb-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          
          {/* بيانات البروفايل */}
          <div className="flex items-end gap-4">
            <Avatar className="-mt-12 h-24 w-24 border-4 border-card shadow-md">
              <AvatarImage 
                src={profile.avatar_url || "/placeholder.svg?key=xvqrg"} 
                alt="Profile" 
              />
              <AvatarFallback className="text-2xl">
                {profile.full_name?.slice(0, 2).toUpperCase() || "ME"}
              </AvatarFallback>
            </Avatar>

            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {profile.full_name || "Anonymous Developer"}
              </h1>
              <p className="text-muted-foreground">
                {profile.role || "Developer"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Level {level} - {profile.xp || 0} XP
              </p>
            </div>
          </div>

          {/* أزرار السوشيال */}
          <div className="flex items-center gap-2">
            {profile.github_url && (
              <Button variant="outline" size="icon" asChild>
                <a href={profile.github_url} target="_blank">
                  <Github className="h-4 w-4" />
                </a>
              </Button>
            )}

            {profile.linkedin_url && (
              <Button variant="outline" size="icon" asChild>
                <a href={profile.linkedin_url} target="_blank">
                  <Linkedin className="h-4 w-4" />
                </a>
              </Button>
            )}

            {profile.website_url && (
              <Button variant="outline" size="icon" asChild>
                <a href={profile.website_url} target="_blank">
                  <Globe className="h-4 w-4" />
                </a>
              </Button>
            )}

            {profile.email && (
              <Button variant="outline" size="icon" asChild>
                <a href={`mailto:${profile.email}`}>
                  <Mail className="h-4 w-4" />
                </a>
              </Button>
            )}

            <Button>
              <Share2 className="mr-2 h-4 w-4" />
              Share Portfolio
            </Button>
          </div>
        </div>

        {/* البايو */}
        <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
          {profile.bio ||
            "Passionate about building clean, accessible web applications. Always learning, always coding!"}
        </p>
      </CardContent>
    </Card>
  )
}
