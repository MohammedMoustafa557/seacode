"use client"

import { Event } from "@/lib/db/types"
import { RegistrationModal } from "@/components/events/registration-modal"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, Clock, BarChart, Users } from "lucide-react"
import { format } from "date-fns"
import { useEffect, useState } from "react"

export function EventsGrid({ events }: { events: Event[] }) {
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (events.length === 0) return null

  // Skip the first event as it's shown in the hero section
  const remainingEvents = events.slice(1)

  if (remainingEvents.length === 0) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12 relative z-20">
      {remainingEvents.map((event) => (
        <Card key={event.id} className="rounded-[2rem] bg-white/5 border-white/10 overflow-hidden glassmorphism flex flex-col transition-all hover:bg-white/10 hover:shadow-2xl hover:scale-[1.02] duration-300">
          {event.cover_image && (
            <div className="h-48 w-full relative group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.cover_image}
                alt={event.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder-course.jpg'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent"></div>
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                 <span className="bg-primary/20 text-primary backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
                  {event.level}
                </span>
                {event.instructor?.avatar_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.instructor.avatar_url} alt="Instructor" className="w-8 h-8 rounded-full border-2 border-background shadow-lg" title={event.instructor.full_name} />
                )}
              </div>
            </div>
          )}
          {!event.cover_image && (
             <div className="p-4 flex justify-between items-center bg-muted/50">
               <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
                {event.level}
              </span>
               {event.instructor?.avatar_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.instructor.avatar_url} alt="Instructor" className="w-8 h-8 rounded-full border-2 border-background shadow-lg" title={event.instructor.full_name} />
                )}
             </div>
          )}

          <CardHeader className="pb-2 flex-grow">
            <CardTitle className="text-xl line-clamp-2 leading-tight group-hover:text-primary transition-colors">{event.title}</CardTitle>
            <div className="flex flex-col gap-2.5 text-sm text-muted-foreground mt-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-primary opacity-80" />
                {isMounted ? format(new Date(event.scheduled_at), "MMM d, yyyy") : "Loading..."}
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-primary opacity-80" />
                {isMounted ? format(new Date(event.scheduled_at), "h:mm a") : "Loading..."}
              </div>
              {event.max_attendees && (
                 <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-primary opacity-80" />
                  {Math.max(0, event.max_attendees - (event._count?.registrations || 0))} seats remaining
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="pb-0">
             <p className="line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
          </CardContent>

          <CardFooter className="pt-6 border-t border-white/5 mt-4">
            <RegistrationModal event={event} buttonText="Claim Your Spot" variant="outline" className="w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
