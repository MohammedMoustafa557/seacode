import { getUpcomingEvents } from "@/actions/events"
import { EventsGrid } from "@/components/events/events-grid"
import { HeroSection } from "@/components/events/hero-section"

export default async function PublicEventsPage() {
  const upcomingEvents = await getUpcomingEvents()

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-primary/10 to-background/0 -z-10 pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/20 rounded-full blur-[100px] -z-10 pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] -z-10 pointer-events-none" />

      <HeroSection nearestEvent={upcomingEvents[0]} />

      <main className="container mx-auto px-6 py-20 z-10 relative">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Upcoming <span className="text-primary text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Workshops</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Join our free interactive sessions led by industry experts. Learn new skills, ask questions, and level up your programming journey.
          </p>
        </div>

        <EventsGrid events={upcomingEvents} />
      </main>
    </div>
  )
}
