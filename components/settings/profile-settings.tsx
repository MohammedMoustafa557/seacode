"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Camera, Github, Linkedin, Globe, Loader2 } from "lucide-react"
import { updateProfileSettings } from "@/app/settings/actions" // استدعاء الأكشن
import { useState } from "react"
import { toast } from "sonner" // يفضل استخدام Toast للعرض

export function ProfileSettings({ profile }: { profile: any }) {
  const [loading, setLoading] = useState(false)

  // فصل الاسم الأول والأخير للعرض (بسيط)
  const [firstName, lastName] = (profile?.full_name || "").split(" ")

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    try {
      await updateProfileSettings(formData)
      toast.success("Profile updated successfully")
    } catch (error) {
      toast.error("Failed to update profile")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Profile Picture</CardTitle>
          <CardDescription>Update your profile photo</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-6">
          <div className="relative">
            <Avatar className="h-24 w-24">
              <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} alt="Profile" className="object-cover" />
              <AvatarFallback>{profile?.full_name?.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            {/* زر رفع الصورة محتاج منطق منفصل للـ Storage، ممكن نأجله أو نعمله بعدين */}
            <button type="button" className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90">
              <Camera className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-2">
            <Button variant="outline" size="sm" type="button">Upload New Photo</Button>
            <p className="text-xs text-muted-foreground">JPG, PNG or GIF. Max 2MB.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Update your personal details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" name="firstName" defaultValue={firstName} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" name="lastName" defaultValue={lastName} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" name="username" defaultValue={profile?.username} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" name="bio" defaultValue={profile?.bio} rows={3} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              {/* Select في Shadcn بيحتاج معالجة خاصة مع الفورم داتا، بنستخدم hidden input كخدعة بسيطة */}
              <Input type="hidden" name="country" id="country-input" defaultValue={profile?.country} />
              <Select defaultValue={profile?.country} onValueChange={(val) => document.getElementById('country-input')?.setAttribute('value', val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="egypt">Egypt</SelectItem>
                  <SelectItem value="saudi">Saudi Arabia</SelectItem>
                  {/* ... باقي الدول */}
                </SelectContent>
              </Select>
            </div>
            {/* نفس الفكرة للـ Timezone */}
          </div>

          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/50 bg-card/50">
        <CardHeader>
           {/* ... نفس الهيدر ... */}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="github">GitHub</Label>
            {/* استخدام Default Value من JSONB لو موجود */}
            <Input id="github" name="github" defaultValue={profile?.social_links?.github} placeholder="https://github.com/..." />
          </div>
          {/* كرر نفس الشيء لـ LinkedIn و Website */}
        </CardContent>
      </Card>
    </form>
  )
}