"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Event } from "@/lib/db/types"
import { markAttendanceAndRewardXp } from "@/actions/events"
import { Button } from "@/components/ui/button"
import { Timer, Loader2, Calendar, MapPin, Video, CheckCircle2 } from "lucide-react"
import { differenceInSeconds, format } from "date-fns"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"

export function LiveEventClient({ event, registration }: { event: Event, registration: any }) {
  const router = useRouter()
  const [currentStatus, setCurrentStatus] = useState(event.status)
  const [timeLeft, setTimeLeft] = useState<{ d: number, h: number, m: number, s: number } | null>(null)
  const [isJoining, setIsJoining] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  // Update status when component recieves new props
  useEffect(() => {
    setIsMounted(true)
    setCurrentStatus(event.status)
  }, [event.status])

  // Realtime subscription for status changes
  useEffect(() => {
    const channel = createClient()
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${event.id}` },
        (payload: any) => {
          console.log('Realtime update:', payload)
          if (payload.new && payload.new.status) {
            setCurrentStatus(payload.new.status)
            if (payload.new.status === 'live') {
              toast.success("Event is starting now!")
            }
          }
        }
      )
      .subscribe()

    return () => {
      createClient().removeChannel(channel)
    }
  }, [event.id])

  // Countdown timer logic
  useEffect(() => {
    if (currentStatus !== 'upcoming') return

    const calculateTimeLeft = () => {
      const now = new Date()
      const eventTime = new Date(event.scheduled_at)
      const diffInSeconds = differenceInSeconds(eventTime, now)

      if (diffInSeconds <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 })
        // Poll backend just in case realtime missed it
        router.refresh()
        return
      }

      setTimeLeft({
        d: Math.floor(diffInSeconds / (3600 * 24)),
        h: Math.floor((diffInSeconds % (3600 * 24)) / 3600),
        m: Math.floor((diffInSeconds % 3600) / 60),
        s: diffInSeconds % 60,
      })
    }

    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)
    return () => clearInterval(timer)
  }, [event.scheduled_at, currentStatus, router])

  // Handle joining when live
  const handleJoin = async () => {
    if (!event.livekit_room_id) {
       toast.error("Room ID not found, please try again in a moment.")
       return
    }

    try {
      setIsJoining(true)

      // Only mark attendance for actual guest registrations
      if (registration && registration.id !== "instructor-override") {
         await markAttendanceAndRewardXp(registration.id)
      }

      // LiveKit token fetch is handled by the meeting view itself
      // We just need to redirect them to the room
      const usernameParam = registration ? `?username=${encodeURIComponent(registration.guest_name)}` : ''
      router.push(`/meeting/${event.livekit_room_id}${usernameParam}`)
    } catch (error) {
      console.error(error)
      toast.error("Failed to join event")
      setIsJoining(false)
    }
  }

  // Completed State
  if (currentStatus === 'completed') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-primary/10 to-background/0 -z-10 pointer-events-none" />
        <div className="max-w-2xl w-full p-12 rounded-[2rem] bg-white/5 border border-white/10 glassmorphism text-center space-y-6">
           <div className="w-24 h-24 mx-auto bg-green-500/10 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
           </div>
           <h1 className="text-4xl font-bold mb-4">Event Completed</h1>
           <p className="text-xl text-muted-foreground mb-8">
             Thank you for attending <strong>{event.title}</strong>!
           </p>
           <Button onClick={() => router.push('/events')} variant="outline" className="rounded-xl px-8 mt-4">
             View More Events
           </Button>
        </div>
      </div>
    )
  }

  // Live State
  if (currentStatus === 'live') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Background animation for live state */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-500/10 rounded-full blur-[120px] -z-10 animate-pulse" />

        <div className="max-w-2xl w-full p-12 rounded-[2rem] bg-card border border-red-500/20 glassmorphism shadow-2xl text-center space-y-8 transform transition-all">

           <div className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-6 py-2 text-sm font-bold text-red-500 uppercase tracking-widest shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              <span className="flex h-3 w-3 rounded-full bg-red-500 mr-3 animate-ping"></span>
              Event is Live
           </div>

           <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">{event.title}</h1>
              <p className="text-xl text-muted-foreground">The instructor has started the session.</p>
           </div>

           <div className="pt-8">
             <Button
               size="lg"
               className="w-full max-w-sm rounded-2xl h-16 text-xl font-bold shadow-lg shadow-primary/25 transition-transform hover:scale-105 gap-3"
               onClick={handleJoin}
               disabled={isJoining}
             >
               {isJoining ? (
                 <><Loader2 className="w-6 h-6 animate-spin" /> Entering Room...</>
               ) : (
                 <><Video className="w-6 h-6" /> Join Live Event</>
               )}
             </Button>
             <p className="text-sm text-muted-foreground mt-6">
                Logged in as: <strong className="text-foreground">{registration?.guest_name || "Guest"}</strong>
             </p>
           </div>
        </div>
      </div>
    )
  }

  // Upcoming / Waiting Room State
  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col">
      <div className="absolute top-0 inset-x-0 h-[50vh] bg-gradient-to-b from-primary/5 to-background/0 -z-10 pointer-events-none" />

      <main className="flex-grow container mx-auto px-6 py-12 flex flex-col items-center justify-center">

        <div className="w-full max-w-3xl space-y-12">

          <div className="text-center space-y-6">
             <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                Waiting Room
             </div>
             <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">{event.title}</h1>
             <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Welcome, {registration?.guest_name}! The session will begin shortly.
             </p>
          </div>

          <div className="relative group perspective mx-auto max-w-lg">
            <div className="absolute -inset-1 rounded-[2.5rem] bg-gradient-to-r from-primary/50 to-secondary/50 opacity-30 group-hover:opacity-60 blur-xl transition duration-1000 group-hover:duration-200"></div>
            <div className="relative rounded-[2rem] bg-card border border-border/50 glassmorphism p-10 shadow-2xl flex flex-col items-center justify-center text-center">

              <div className="mb-8">
                <Timer className="w-16 h-16 text-primary mx-auto mb-6 opacity-80 animate-pulse" />
                <h3 className="text-2xl font-semibold mb-2">Starts In</h3>
              </div>

              {timeLeft ? (
                <div className="grid grid-cols-4 gap-4 sm:gap-6 w-full">
                  <div className="flex flex-col">
                    <span className="text-4xl sm:text-6xl font-bold font-mono tracking-tighter">{String(timeLeft.d).padStart(2, '0')}</span>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mt-2 font-medium">Days</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-4xl sm:text-6xl font-bold font-mono tracking-tighter">{String(timeLeft.h).padStart(2, '0')}</span>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mt-2 font-medium">Hours</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-4xl sm:text-6xl font-bold font-mono tracking-tighter">{String(timeLeft.m).padStart(2, '0')}</span>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mt-2 font-medium">Mins</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-4xl sm:text-6xl font-bold font-mono tracking-tighter text-primary">{String(timeLeft.s).padStart(2, '0')}</span>
                    <span className="text-xs text-primary uppercase tracking-wider mt-2 font-bold">Secs</span>
                  </div>
                </div>
              ) : (
                 <div className="h-[96px] flex items-center justify-center">
                   <Loader2 className="w-8 h-8 text-primary animate-spin" />
                 </div>
              )}

              <div className="mt-10 pt-6 border-t border-border/50 w-full flex items-center justify-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                   <Calendar className="w-4 h-4" />
                   {isMounted ? format(new Date(event.scheduled_at), "MMM d, yyyy") : "Loading..."}
                </div>
                <span>•</span>
                <div className="flex items-center gap-2">
                   <MapPin className="w-4 h-4" />
                   {event.level}
                </div>
              </div>
            </div>
          </div>

          <div className="text-center">
             <p className="text-sm text-muted-foreground bg-secondary/50 inline-block px-4 py-2 rounded-full">
                This page will automatically update when the instructor starts the session.
             </p>
          </div>

        </div>
      </main>
    </div>
  )
}
