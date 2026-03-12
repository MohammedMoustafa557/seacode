"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { startLiveEvent, endEvent } from "@/actions/events"
import { EventLeadsModal } from "@/components/instructor/events/event-leads-modal"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, BarChart, Video, CheckCircle } from "lucide-react"
import { format, differenceInMinutes } from "date-fns"
import { toast } from "sonner"
import { Event } from "@/lib/db/types"

export function EventCard({ event }: { event: Event }) {
  const router = useRouter()
  const [isStarting, setIsStarting] = useState(false)
  const [timeUntilEvent, setTimeUntilEvent] = useState<number | null>(null)

  useEffect(() => {
    // Check time until event
    const checkTime = () => {
      const mins = differenceInMinutes(new Date(event.scheduled_at), new Date())
      setTimeUntilEvent(mins)
    }

    checkTime()
    const interval = setInterval(checkTime, 60000) // Update every minute
    return () => clearInterval(interval)
  }, [event.scheduled_at])

  // Can go live 15 mins before scheduled time
  const canGoLive = event.status === "upcoming" && timeUntilEvent !== null && timeUntilEvent <= 15

  const handleStartLive = async () => {
    try {
      setIsStarting(true)
      const data = await startLiveEvent(event.id)
      toast.success("Event is now live!")
      router.push(`/meeting/${data.livekit_room_id}`)
    } catch (error: any) {
      toast.error(error.message || "Failed to start event")
      setIsStarting(false)
    }
  }

  const handleEndEvent = async () => {
    try {
      setIsStarting(true)
      await endEvent(event.id)
      toast.success("Event ended successfully")
    } catch (error: any) {
      toast.error(error.message || "Failed to end event")
      setIsStarting(false)
    }
  }

  const getStatusBadge = () => {
    switch (event.status) {
      case "live":
        return <span className="bg-red-500/10 text-red-500 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> LIVE</span>
      case "completed":
        return <span className="bg-green-500/10 text-green-500 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1"><CheckCircle className="w-3 h-3" /> COMPLETED</span>
      default:
        return <span className="bg-blue-500/10 text-blue-500 px-3 py-1 rounded-full text-xs font-semibold">UPCOMING</span>
    }
  }

  return (
    <Card className="rounded-[2rem] bg-white/5 border-white/10 overflow-hidden glassmorphism flex flex-col transition-all hover:bg-white/10">
      {event.cover_image && (
        <div className="h-48 w-full relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.cover_image}
            alt={event.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/placeholder-course.jpg'
            }}
          />
          <div className="absolute top-4 right-4">
            {getStatusBadge()}
          </div>
        </div>
      )}
      {!event.cover_image && (
        <div className="p-4 flex justify-end">
          {getStatusBadge()}
        </div>
      )}

      <CardHeader className="pb-2 flex-grow">
        <CardTitle className="text-xl line-clamp-2">{event.title}</CardTitle>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground mt-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {format(new Date(event.scheduled_at), "MMM d, yyyy")}
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            {format(new Date(event.scheduled_at), "h:mm a")}
            {timeUntilEvent !== null && timeUntilEvent > 0 && event.status === "upcoming" && (
              <span className="text-xs ml-1 bg-secondary px-2 rounded-full py-0.5">
                (In {Math.max(1, Math.floor(timeUntilEvent / 60))}h {timeUntilEvent % 60}m)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <BarChart className="w-4 h-4 text-primary" />
            {event.level}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <EventLeadsModal eventId={event.id} />
      </CardContent>

      <CardFooter className="pt-2 border-t border-white/5">
        {event.status === "upcoming" && (
          <Button
            className="w-full rounded-xl gap-2 font-semibold"
            variant={canGoLive ? "default" : "secondary"}
            disabled={!canGoLive || isStarting}
            onClick={handleStartLive}
          >
            <Video className="w-4 h-4" />
            {isStarting ? "Starting..." : "Start Live Event"}
          </Button>
        )}

        {event.status === "live" && (
          <div className="w-full flex gap-2">
             <Button
              className="w-1/2 rounded-xl gap-2"
              variant="default"
              onClick={() => router.push(`/meeting/${event.livekit_room_id}`)}
            >
              <Video className="w-4 h-4" /> Rejoin
            </Button>
            <Button
              className="w-1/2 rounded-xl gap-2"
              variant="destructive"
              disabled={isStarting}
              onClick={handleEndEvent}
            >
              End Event
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  )
}
