"use client"

import { useState, useEffect } from "react"
import { MapPin, Calendar, Users, Clock, QrCode, LogIn, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { createClient } from "@/utils/supabase/client"
import { GroupWorkspace } from "./group-workspace"
import confetti from "canvas-confetti"

interface Meetup {
  id: string
  title: string
  description: string
  location_name: string
  coordinates: { lat: number; lng: number }
  start_time: string
  max_attendees: number
  attendees: number
  tags: string[]
}

export function OfflineMap() {
  const [meetups, setMeetups] = useState<Meetup[]>([])
  const [selectedMeetup, setSelectedMeetup] = useState<Meetup | null>(null)
  const [showQR, setShowQR] = useState(false)
  const [joinedMeetups, setJoinedMeetups] = useState<Record<string, boolean>>({})
  const [checkedInMeetups, setCheckedInMeetups] = useState<Record<string, boolean>>({})
  const [xpAwardedMeetups, setXpAwardedMeetups] = useState<Record<string, boolean>>({})
  const [userId, setUserId] = useState<string | null>(null)
  const [activeWorkspaceMeetup, setActiveWorkspaceMeetup] = useState<Meetup | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      }

      // Fetch meetups from DB
      const { data: meetupsData, error: meetupsError } = await supabase
        .from('meetups')
        .select('*')
        .order('start_time', { ascending: true })

      if (meetupsData && meetupsData.length > 0) {
        const formatted = meetupsData.map(m => ({
          ...m,
          attendees: 0, // Would normally fetch from meetup_attendees aggregate
          tags: ['Community', 'Study'], // Mock tags for now
        }))
        setMeetups(formatted)
      } else {
        // Fallback to mock data if DB is empty or fails
        setMeetups([
          {
            id: 'mock-1',
            title: "Cairo Frontend Meetup",
            description: "Join us to discuss React and Next.js.",
            location_name: "Costa Coffee, Maadi",
            start_time: "2025-12-15T17:00:00Z",
            attendees: 12,
            max_attendees: 20,
            tags: ["React", "JavaScript"],
            coordinates: { lat: 30.0444, lng: 31.2357 },
          },
          {
            id: 'mock-2',
            title: "Node.js Study Circle",
            description: "Backend deep dive.",
            location_name: "The Hub, Downtown",
            start_time: "2025-12-18T18:00:00Z",
            attendees: 8,
            max_attendees: 15,
            tags: ["Node.js", "Backend"],
            coordinates: { lat: 30.0626, lng: 31.2497 },
          }
        ])
      }

      if (user) {
        // Fetch user's attendance status
        const { data: attendance } = await supabase
          .from('meetup_attendees')
          .select('meetup_id, status')
          .eq('user_id', user.id)

        if (attendance) {
          const joined: Record<string, boolean> = {}
          const checkedIn: Record<string, boolean> = {}
          const xpAwarded: Record<string, boolean> = {}
          attendance.forEach(a => {
            if (a.status === 'joined') joined[a.meetup_id] = true
            if (a.status === 'checked_in') {
              joined[a.meetup_id] = true
              checkedIn[a.meetup_id] = true
              if (a.xp_awarded) xpAwarded[a.meetup_id] = true
            }
          })
          setJoinedMeetups(joined)
          setCheckedInMeetups(checkedIn)
          setXpAwardedMeetups(xpAwarded)
        }
      }
    }

    init()
  }, [])

  const isValidUUID = (uuid: string) => {
    const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return regex.test(uuid);
  };

  const handleJoin = async (meetupId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!userId) {
      toast.error("Please log in to join meetups.")
      return
    }

    try {
      if (isValidUUID(meetupId)) {
        const { error } = await supabase
          .from('meetup_attendees')
          .insert({
            meetup_id: meetupId,
            user_id: userId,
            status: 'joined'
          })

        // If error is unique constraint, they already joined, otherwise throw
        if (error && error.code !== '23505') throw error
      }

      setJoinedMeetups(prev => ({ ...prev, [meetupId]: true }))
      toast.success(isValidUUID(meetupId) ? "Successfully joined the meetup!" : "Successfully joined the meetup! (Mock)")
    } catch (err) {
      console.error('Join error:', err)
      // For mock logic fallback
      setJoinedMeetups(prev => ({ ...prev, [meetupId]: true }))
      toast.success("Successfully joined the meetup! (Mock)")
    }
  }

  const handleCheckIn = async () => {
    if (!selectedMeetup || !userId) {
      toast.error("Please log in to check in.")
      return
    }

    try {
      const isAlreadyAwarded = xpAwardedMeetups[selectedMeetup.id]

      if (isValidUUID(selectedMeetup.id)) {
        // 1. Update status to checked_in
        await supabase
          .from('meetup_attendees')
          .upsert({
            meetup_id: selectedMeetup.id,
            user_id: userId,
            status: 'checked_in',
            xp_awarded: true
          }, { onConflict: 'meetup_id, user_id' })

        // 2. Call RPC to increment XP (Guard against double-awarding)
        if (!isAlreadyAwarded) {
          await supabase.rpc('increment_user_xp', {
            user_id_param: userId,
            xp_amount: 100
          })
          setXpAwardedMeetups(prev => ({ ...prev, [selectedMeetup.id]: true }))
        }
      } else {
        // Mock fallback for non-UUIDs
        if (!isAlreadyAwarded) {
          setXpAwardedMeetups(prev => ({ ...prev, [selectedMeetup.id]: true }))
        }
      }

      triggerSuccess(isAlreadyAwarded)
    } catch (err) {
      console.error('CheckIn error:', err)
      triggerSuccess() // Fallback for mock mode
    }
  }

  const triggerSuccess = (isAlreadyAwarded = false) => {
    setCheckedInMeetups((prev) => ({
      ...prev,
      [selectedMeetup!.id]: true,
    }))

    if (!isAlreadyAwarded) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#ffffff']
      })
      toast.success("Check-in successful! +100 XP earned.")
    } else {
      toast.success("Welcome back to the workspace!")
    }

    setIsTransitioning(true)
    setTimeout(() => {
      setShowQR(false)
      setActiveWorkspaceMeetup(selectedMeetup)
      setIsTransitioning(false)
    }, 2000)
  }

  if (activeWorkspaceMeetup) {
    return (
      <div className={`transition-opacity duration-500 ease-in-out ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
        <GroupWorkspace
          meetup={activeWorkspaceMeetup}
          onExit={() => setActiveWorkspaceMeetup(null)}
        />
      </div>
    )
  }

  return (
    <div className={`space-y-6 transition-opacity duration-500 ease-in-out ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
      {/* Map placeholder */}
      <Card className="overflow-hidden border-white/5 bg-[#0e0e12]">
        <div className="relative h-[400px] bg-[#111115]">
          <img src="/city-map-markers.png" alt="Map" className="h-full w-full object-cover opacity-50" />
          {/* Map markers */}
          {meetups.map((meetup, index) => (
            <button
              key={meetup.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-bounce"
              style={{
                top: `${30 + index * 20}%`,
                left: `${20 + index * 25}%`,
              }}
              onClick={() => setSelectedMeetup(meetup)}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full shadow-lg ring-4 ${checkedInMeetups[meetup.id] ? 'bg-green-500 ring-green-500/30' : 'bg-[#a855f7] ring-[#a855f7]/30'}`}>
                {checkedInMeetups[meetup.id] ? <CheckCircle2 className="h-5 w-5 text-white" /> : <MapPin className="h-5 w-5 text-white" />}
              </div>
            </button>
          ))}
          <div className="absolute bottom-4 left-4 rounded-lg bg-[#18181f]/95 p-3 shadow-lg backdrop-blur border border-white/5">
            <p className="text-sm font-medium text-white">{meetups.length} Study Circles Nearby</p>
            <p className="text-xs text-gray-400">Click a marker for details</p>
          </div>
        </div>
      </Card>

      {/* Event cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {meetups.map((meetup) => {
          const isJoined = joinedMeetups[meetup.id]
          const isCheckedIn = checkedInMeetups[meetup.id]
          const date = new Date(meetup.start_time)

          return (
            <Card
              key={meetup.id}
              className="cursor-pointer transition-colors bg-[#0e0e12] border-white/5 hover:border-[#a855f7]/50"
              onClick={() => setSelectedMeetup(meetup)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-white">{meetup.title}</CardTitle>
                <div className="flex flex-wrap gap-1">
                  {meetup.tags.map((tag) => (
                    <Badge key={tag} className="text-xs bg-white/5 text-gray-300 hover:bg-white/10">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <MapPin className="h-4 w-4" />
                    <span>{meetup.location_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Calendar className="h-4 w-4" />
                    <span>{date.toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Clock className="h-4 w-4" />
                    <span>{date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Users className="h-4 w-4" />
                    <span>
                      {meetup.attendees}/{meetup.max_attendees} attending
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  {!isJoined && !isCheckedIn ? (
                    <Button
                      className="w-full bg-[#18181f] text-white hover:bg-white/10 border border-white/5"
                      onClick={(e) => handleJoin(meetup.id, e)}
                    >
                      <LogIn className="mr-2 h-4 w-4" />
                      Join Meetup
                    </Button>
                  ) : (
                    <Button
                      className={`w-full ${isCheckedIn ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border-green-500/30' : 'bg-[#a855f7] text-white hover:bg-[#9333ea]'}`}
                      disabled={isCheckedIn}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!isCheckedIn) {
                          setSelectedMeetup(meetup)
                          setShowQR(true)
                        }
                      }}
                    >
                      {isCheckedIn ? (
                        <>
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Checked In
                        </>
                      ) : (
                        <>
                          <QrCode className="mr-2 h-4 w-4" />
                          Check In Now
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* QR Code Check-in Dialog */}
      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent className="bg-[#0e0e12] border-white/5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-foreground font-semibold text-white">Check In to Event</DialogTitle>
            <DialogDescription className="sr-only">
              Scan this QR code to check in to the meetup.
            </DialogDescription>
          </DialogHeader>
          {selectedMeetup && (
            <div className="space-y-6 py-4">
              <div className="text-center">
                <p className="font-medium text-white text-lg">{selectedMeetup.title}</p>
                <p className="text-sm text-gray-400">{selectedMeetup.location_name}</p>
              </div>

              <div className="mx-auto flex flex-col items-center justify-center space-y-4">
                <div className="flex h-56 w-56 items-center justify-center rounded-2xl bg-[#1c1c24] border border-white/5 relative overflow-hidden">
                  <QRCodeSVG
                    value={JSON.stringify({ meetup_id: selectedMeetup.id, user_id: userId || 'guest' })}
                    size={160}
                    bgColor="#1c1c24"
                    fgColor="#ffffff"
                    level="Q"
                    className="mx-auto"
                  />
                  {/* Subtle scanning scanner line animation */}
                  <div className="absolute top-0 left-0 w-full h-1 bg-[#a855f7]/50 blur-sm animate-[scan_2s_ease-in-out_infinite]" />
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-gray-500 hover:text-white"
                  onClick={handleCheckIn}
                >
                  Simulate Scan
                </Button>
              </div>

              <p className="text-center text-sm text-gray-400 px-4">
                Show this QR code to the event organizer to confirm your attendance and earn 100 XP!
              </p>

              <Button
                className="w-full bg-[#a855f7] hover:bg-[#9333ea] text-white font-medium shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                onClick={handleCheckIn}
              >
                Done
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
