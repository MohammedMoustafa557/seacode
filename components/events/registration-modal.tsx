"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { registerForEvent } from "@/actions/events"
import { Event } from "@/lib/db/types"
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
import { Calendar, Phone, Mail, User, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import confetti from "canvas-confetti"
import { format } from "date-fns"

export function RegistrationModal({
  event,
  buttonText = "Register",
  variant = "default",
  className = ""
}: {
  event: Event,
  buttonText?: string,
  variant?: "default" | "outline" | "secondary" | "ghost" | "link",
  className?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  async function onSubmit(formData: FormData) {
    try {
      setIsLoading(true)
      formData.append("event_id", event.id)

      await registerForEvent(formData)

      setIsSuccess(true)

      // Trigger celebration
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#26ccff', '#a25afd', '#ff5e7e', '#88ff5a', '#fcff42']
      })

    } catch (error: any) {
      toast.error(error.message || "Failed to register")
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleCalendar = () => {
    const title = encodeURIComponent(event.title)
    const details = encodeURIComponent(event.description || `Join the free workshop: ${event.title}`)
    const dates = `${format(new Date(event.scheduled_at), "yyyyMMdd'T'HHmmss'Z'")}/${format(new Date(new Date(event.scheduled_at).getTime() + 60 * 60 * 1000), "yyyyMMdd'T'HHmmss'Z'")}`
    const location = encodeURIComponent(`${window.location.origin}/events/live/${event.id}`)

    window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${dates}&location=${location}`, '_blank')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} className={`rounded-xl font-semibold gap-2 transition-transform hover:scale-105 ${className}`}>
          {buttonText}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[450px] rounded-[2rem] bg-background/95 backdrop-blur-2xl border border-white/10 shadow-2xl p-0 overflow-hidden">

        {isSuccess ? (
           <div className="p-8 text-center space-y-6 flex flex-col items-center">
             <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-2">
                <CheckCircle2 className="w-10 h-10 text-green-500" />
             </div>
             <div>
                <DialogTitle className="text-2xl font-bold">You're in!</DialogTitle>
                <DialogDescription className="text-base mt-2">
                  Your spot for <strong className="text-foreground">{event.title}</strong> has been secured.
                </DialogDescription>
             </div>

             <div className="bg-secondary/50 p-4 rounded-xl w-full text-sm flex items-start gap-3 text-left">
               <Calendar className="w-5 h-5 text-primary shrink-0 mt-0.5" />
               <div>
                  <p className="font-semibold text-foreground">{format(new Date(event.scheduled_at), "EEEE, MMMM d, yyyy")}</p>
                  <p className="text-muted-foreground">{format(new Date(event.scheduled_at), "h:mm a")}</p>
               </div>
             </div>

             <div className="flex flex-col gap-3 w-full pt-4">
                <Button onClick={handleGoogleCalendar} variant="outline" className="w-full rounded-xl gap-2 font-medium">
                  <Calendar className="w-4 h-4" /> Add to Google Calendar
                </Button>
                <Button onClick={() => router.push(`/events/live/${event.id}`)} className="w-full rounded-xl gap-2 font-medium bg-primary hover:bg-primary/90">
                  Go to Event Room
                </Button>
             </div>
           </div>
        ) : (
          <>
            <div className="p-8 pb-4">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold">Register for Free</DialogTitle>
                <DialogDescription className="text-base">
                  Reserve your spot for <span className="text-foreground font-medium">{event.title}</span>. No account required.
                </DialogDescription>
                <div className="mt-3 inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-3 py-1.5 rounded-lg border border-primary/20">
                  🎁 Register now to claim your 20% discount code!
                </div>
              </DialogHeader>
            </div>

            <form action={onSubmit} className="p-8 pt-0 space-y-5">
              <div className="space-y-2 relative">
                <Label htmlFor="guest_name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="guest_name" name="guest_name" required placeholder="John Doe" className="pl-10 rounded-xl bg-background/50 border-white/10 focus:border-primary/50" />
                </div>
              </div>

              <div className="space-y-2 relative">
                <Label htmlFor="guest_email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="guest_email" name="guest_email" type="email" required placeholder="john@example.com" className="pl-10 rounded-xl bg-background/50 border-white/10 focus:border-primary/50" />
                </div>
              </div>

              <div className="space-y-2 relative">
                <Label htmlFor="guest_phone">WhatsApp Number <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="guest_phone" name="guest_phone" type="tel" placeholder="+1 234 567 8900" className="pl-10 rounded-xl bg-background/50 border-white/10 focus:border-primary/50" />
                </div>
              </div>

              <div className="pt-6">
                <Button type="submit" disabled={isLoading} className="w-full rounded-xl h-12 text-lg font-semibold shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02]">
                  {isLoading ? "Securing Spot..." : "Secure My Spot"}
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-4">
                  By registering, you agree to receive event updates.
                </p>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
