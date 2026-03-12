"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createEvent } from "@/actions/events"
import { toast } from "sonner"
import { Plus } from "lucide-react"

export function CreateEventModal() {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  async function onSubmit(formData: FormData) {
    try {
      setIsLoading(true)

      // 🟢 التعديل السحري: تظبيط التوقيت لكل دول العالم
      const rawDate = formData.get("scheduled_at") as string
      if (rawDate) {
        // بناخد التاريخ المحلي اللي الإنستركتور كتبه، ونحوله لتوقيت عالمي دقيق
        const correctUTCDate = new Date(rawDate).toISOString()
        // بنرجع نحطه تاني في الداتا قبل ما تتبعت للسيرفر
        formData.set("scheduled_at", correctUTCDate)
      }

      await createEvent(formData)
      toast.success("Event created successfully!")
      setOpen(false)
    } catch (error: any) {
      toast.error(error.message || "Failed to create event")
    } finally {
      setIsLoading(false)
    }
  }

  return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button className="rounded-2xl gap-2">
            <Plus className="h-4 w-4" /> Create Event
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] bg-background/95 backdrop-blur-md">
          <DialogHeader>
            <DialogTitle>Create Free Event</DialogTitle>
            <DialogDescription>
              Host a new free workshop or event to generate leads.
            </DialogDescription>
          </DialogHeader>
          <form action={onSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="title">Event Title</Label>
              <Input id="title" name="title" required placeholder="e.g. Intro to Next.js" className="rounded-xl" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" placeholder="What will students learn?" className="rounded-xl" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cover_image">Cover Image URL</Label>
              <Input id="cover_image" name="cover_image" type="url" placeholder="https://..." className="rounded-xl" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled_at">Date & Time</Label>
                <Input id="scheduled_at" name="scheduled_at" type="datetime-local" required className="rounded-xl" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="level">Level</Label>
                <Select name="level" defaultValue="Beginner">
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                    <SelectItem value="Advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_attendees">Max Attendees (Optional)</Label>
              <Input id="max_attendees" name="max_attendees" type="number" min="1" placeholder="Unlimited" className="rounded-xl" />
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={isLoading} className="rounded-xl w-full">
                {isLoading ? "Creating..." : "Create Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
  )
}