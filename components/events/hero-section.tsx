"use client"

import { useEffect, useState } from "react"
import { RegistrationModal } from "@/components/events/registration-modal"
import { Event } from "@/lib/db/types"
import { differenceInSeconds } from "date-fns"
import { Timer, Calendar, MapPin, Video, Gift, Target, Users, CheckCircle2 } from "lucide-react"

export function HeroSection({ nearestEvent }: { nearestEvent?: Event }) {
  const [timeLeft, setTimeLeft] = useState<{ d: number, h: number, m: number, s: number } | null>(null)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    if (!nearestEvent) return

    const calculateTimeLeft = () => {
      const now = new Date()
      const eventTime = new Date(nearestEvent.scheduled_at)
      const diffInSeconds = differenceInSeconds(eventTime, now)

      if (diffInSeconds <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 })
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
  }, [nearestEvent])

  if (!nearestEvent) {
    return (
        <section className="py-24 px-6 text-center max-w-4xl mx-auto">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-7xl mb-6">
            Free Live <span className="text-primary text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Programming</span> Workshops
          </h1>
          <p className="text-xl text-muted-foreground mb-12">
            Join our expert-led sessions to learn new skills, ask questions, and accelerate your coding journey.
          </p>
          <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10 glassmorphism shadow-2xl">
            <h3 className="text-2xl font-bold mb-2">No upcoming events right now</h3>
            <p className="text-muted-foreground">Check back soon for new exciting workshops!</p>
          </div>
        </section>
    )
  }

  return (
      <section className="py-24 px-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
              Next Upcoming Event
            </div>

            <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl leading-tight">
              <span className="text-primary text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">{nearestEvent.title}</span>
            </h1>

            <p className="text-xl text-muted-foreground line-clamp-3">
              {nearestEvent.description}
            </p>

            <div className="flex flex-wrap gap-3 text-sm font-medium">
              <div className="flex items-center gap-2 bg-secondary/50 px-4 py-2 rounded-xl">
                <Calendar className="w-4 h-4 text-primary" />
                {isMounted ? (
                    `${new Date(nearestEvent.scheduled_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at ${new Date(nearestEvent.scheduled_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
                ) : (
                    "Loading date..."
                )}
              </div>
              <div className="flex items-center gap-2 bg-secondary/50 px-4 py-2 rounded-xl">
                <Video className="w-4 h-4 text-primary" />
                Live Online
              </div>
              <div className="flex items-center gap-2 bg-secondary/50 px-4 py-2 rounded-xl">
                <MapPin className="w-4 h-4 text-primary" />
                {nearestEvent.level}
              </div>
            </div>

            {/* 🎯 Marketing Section: The Hook & Value Proposition */}
            <div className="bg-background/40 border border-white/5 rounded-2xl p-6 space-y-6 mt-6">

              {/* The Bonus (Hook) */}
              <div className="flex items-start gap-4 bg-primary/10 border border-primary/20 p-4 rounded-xl">
                <Gift className="w-8 h-8 text-primary shrink-0 mt-1 animate-bounce" />
                <div>
                  <h4 className="font-bold text-foreground text-lg">Exclusive Bonus for Attendees! 🎁</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Attend the live session to the end to receive a special <strong className="text-primary">20% discount code</strong> for our private bootcamps and a free Cheatsheet PDF.
                  </p>
                </div>
              </div>

              {/* What you will learn & Who is it for */}
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold flex items-center gap-2 mb-3 text-foreground">
                    <Target className="w-5 h-5 text-primary"/> What you'll learn
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Real-world tech insights</li>
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Step-by-step practical guide</li>
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Q&A session with the expert</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold flex items-center gap-2 mb-3 text-foreground">
                    <Users className="w-5 h-5 text-primary"/> Who is this for?
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Complete beginners</li>
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Students & Graduates</li>
                    <li><CheckCircle2 className="w-4 h-4 inline text-green-500 mr-2"/> Developers seeking growth</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-4">
              <RegistrationModal event={nearestEvent} buttonText="Register for Free Now" />
              {nearestEvent.max_attendees && (
                  <div className="text-sm font-medium text-muted-foreground">
                    <span className="text-primary font-bold">{Math.max(0, nearestEvent.max_attendees - (nearestEvent._count?.registrations || 0))}</span> seats remaining
                  </div>
              )}
            </div>
          </div>

          {/* Timer Card - Left unchanged, it's perfect */}
          <div className="relative group perspective">
            <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-r from-primary to-secondary opacity-30 group-hover:opacity-50 blur transition duration-1000 group-hover:duration-200"></div>
            <div className="relative rounded-[2rem] bg-card border border-border/50 glassmorphism p-8 shadow-2xl flex flex-col items-center justify-center text-center transform transition-transform duration-500 hover:scale-[1.02]">

              <div className="mb-8">
                <Timer className="w-12 h-12 text-primary mx-auto mb-4 opacity-80" />
                <h3 className="text-2xl font-bold">Starts In</h3>
              </div>

              {timeLeft && (
                  <div className="grid grid-cols-4 gap-4 w-full max-w-sm">
                    <div className="flex flex-col">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tighter">{String(timeLeft.d).padStart(2, '0')}</span>
                      <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Days</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tighter">{String(timeLeft.h).padStart(2, '0')}</span>
                      <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Hours</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tighter">{String(timeLeft.m).padStart(2, '0')}</span>
                      <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Mins</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tighter text-primary">{String(timeLeft.s).padStart(2, '0')}</span>
                      <span className="text-xs text-primary uppercase tracking-wider mt-1">Secs</span>
                    </div>
                  </div>
              )}

              {!timeLeft && (
                  <div className="h-[72px] flex items-center justify-center text-muted-foreground animate-pulse">
                    Calculating...
                  </div>
              )}

              <div className="mt-8 pt-6 border-t border-border/50 w-full flex items-center justify-center gap-3">
                {nearestEvent.instructor?.avatar_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={nearestEvent.instructor.avatar_url} alt="Instructor" className="w-10 h-10 rounded-full border-2 border-primary/20" />
                )}
                <div className="text-left text-sm">
                  <p className="text-muted-foreground">Led by</p>
                  <p className="font-semibold">{nearestEvent.instructor?.full_name || 'Expert Instructor'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
  )
}