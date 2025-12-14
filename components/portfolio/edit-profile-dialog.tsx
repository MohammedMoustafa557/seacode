'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Pencil } from "lucide-react"
import { updateProfile } from "@/app/portfolio/actions"

export function EditProfileDialog({ profile }: { profile: any }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="absolute top-4 right-4 hover:bg-white/20 text-white z-10">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>تعديل الملف الشخصي</DialogTitle>
        </DialogHeader>
        <form action={async (formData) => {
            await updateProfile(formData);
            setOpen(false);
        }} className="grid gap-4 py-4">
          
          <div className="grid gap-2">
            <Label htmlFor="fullName">الاسم الكامل</Label>
            <Input id="fullName" name="fullName" defaultValue={profile.full_name} required />
          </div>

          {/* الإضافة الجديدة: خانة رابط الصورة */}
          <div className="grid gap-2">
            <Label htmlFor="avatar">رابط الصورة الشخصية (URL)</Label>
            <Input id="avatar" name="avatar" defaultValue={profile.avatar_url} placeholder="https://example.com/me.jpg" />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="role">المسمى الوظيفي</Label>
            <Input id="role" name="role" defaultValue={profile.role} />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="bio">نبذة عنك</Label>
            <Textarea id="bio" name="bio" defaultValue={profile.bio} />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Github URL</Label>
              <Input name="github" defaultValue={profile.github_url} placeholder="https://..." />
            </div>
            <div className="grid gap-2">
              <Label>LinkedIn URL</Label>
              <Input name="linkedin" defaultValue={profile.linkedin_url} placeholder="https://..." />
            </div>
          </div>
          <div className="grid gap-2">
             <Label>Website URL</Label>
             <Input name="website" defaultValue={profile.website_url} placeholder="https://..." />
          </div>

          <Button type="submit">حفظ التغييرات</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}