"use client"

import { useState, useEffect } from "react"
import { MapPin, Calendar, Users, Clock, QrCode } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { createClient } from "@/utils/supabase/client"
import { GroupWorkspace } from "./group-workspace"

const meetups = [
  {
    id: 1,
    title: "Cairo Frontend Meetup",
    location: "Costa Coffee, Maadi",
    date: "Dec 15, 2025",
    time: "5:00 PM",
    attendees: 12,
    maxAttendees: 20,
    tags: ["React", "JavaScript"],
    coordinates: { lat: 30.0444, lng: 31.2357 },
  },
  {
    id: 2,
    title: "Node.js Study Circle",
    location: "The Hub, Downtown",
    date: "Dec 18, 2025",
    time: "6:00 PM",
    attendees: 8,
    maxAttendees: 15,
    tags: ["Node.js", "Backend"],
    coordinates: { lat: 30.0626, lng: 31.2497 },
  },
  {
    id: 3,
    title: "Clean Code Workshop",
    location: "Tech Hub, New Cairo",
    date: "Dec 20, 2025",
    time: "4:00 PM",
    attendees: 15,
    maxAttendees: 25,
    tags: ["Clean Code", "Best Practices"],
    coordinates: { lat: 30.0074, lng: 31.4913 },
  },
]

export function OfflineMap() {
  const [selectedMeetup, setSelectedMeetup] = useState<(typeof meetups)[0] | null>(null)
  const [showQR, setShowQR] = useState(false)
  const [checkedInMeetups, setCheckedInMeetups] = useState<Record<number, boolean>>({})
  const [userId, setUserId] = useState<string | null>(null)
  const [activeWorkspaceMeetup, setActiveWorkspaceMeetup] = useState<(typeof meetups)[0] | null>(null)

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      }
    }
    fetchUser()
  }, [])

  const handleCheckIn = () => {
    if (!selectedMeetup) return

    setCheckedInMeetups((prev) => ({
      ...prev,
      [selectedMeetup.id]: true,
    }))

    toast.success("Check-in successful! +100 XP earned.")

    setTimeout(() => {
      setShowQR(false)
      setActiveWorkspaceMeetup(selectedMeetup)
    }, 2000)
  }

  if (activeWorkspaceMeetup) {
    return (
      <GroupWorkspace
        meetup={activeWorkspaceMeetup}
        onExit={() => setActiveWorkspaceMeetup(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Map placeholder */}
      <Card className="overflow-hidden">
        <div className="relative h-[400px] bg-muted">
          <img src="/city-map-markers.png" alt="Map" className="h-full w-full object-cover opacity-80" />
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary shadow-lg ring-4 ring-primary/30">
                <MapPin className="h-5 w-5 text-primary-foreground" />
              </div>
            </button>
          ))}
          <div className="absolute bottom-4 left-4 rounded-lg bg-card/95 p-3 shadow-lg backdrop-blur">
            <p className="text-sm font-medium text-foreground">{meetups.length} Study Circles Nearby</p>
            <p className="text-xs text-muted-foreground">Click a marker for details</p>
          </div>
        </div>
      </Card>

      {/* Event cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {meetups.map((meetup) => (
          <Card
            key={meetup.id}
            className="cursor-pointer transition-colors hover:border-primary/50"
            onClick={() => setSelectedMeetup(meetup)}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{meetup.title}</CardTitle>
              <div className="flex flex-wrap gap-1">
                {meetup.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{meetup.location}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{meetup.date}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>{meetup.time}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>
                  {meetup.attendees}/{meetup.maxAttendees} attending
                </span>
              </div>
              <Button
                className="mt-3 w-full"
                variant={checkedInMeetups[meetup.id] ? "secondary" : "default"}
                disabled={checkedInMeetups[meetup.id]}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!checkedInMeetups[meetup.id]) {
                    setSelectedMeetup(meetup)
                    setShowQR(true)
                  }
                }}
              >
                <QrCode className="mr-2 h-4 w-4" />
                {checkedInMeetups[meetup.id] ? "Checked In" : "Check In"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* QR Code Check-in Dialog */}
      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent className="bg-[#0e0e12] border-white/5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-foreground font-semibold">Check In to Event</DialogTitle>
          </DialogHeader>
          {selectedMeetup && (
            <div className="space-y-6 py-4">
              <div className="text-center">
                <p className="font-medium text-foreground text-lg">{selectedMeetup.title}</p>
                <p className="text-sm text-muted-foreground">{selectedMeetup.location}</p>
              </div>

              <div className="mx-auto flex flex-col items-center justify-center space-y-4">
                <div className="flex h-56 w-56 items-center justify-center rounded-2xl bg-[#1c1c24] border border-white/5">
                  <QRCodeSVG
                    value={JSON.stringify({ meetup_id: selectedMeetup.id, user_id: userId || 'guest' })}
                    size={160}
                    bgColor="#1c1c24"
                    fgColor="#ffffff"
                    level="Q"
                    className="mx-auto"
                  />
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleCheckIn}
                >
                  Simulate Scan
                </Button>
              </div>

              <p className="text-center text-sm text-muted-foreground px-4">
                Show this QR code to the event organizer to confirm your attendance and earn 100 XP!
              </p>

              <Button
                className="w-full bg-[#a855f7] hover:bg-[#9333ea] text-white font-medium"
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
