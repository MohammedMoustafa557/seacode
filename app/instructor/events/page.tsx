import { getInstructorEvents } from "@/actions/events"
import { EventCard } from "@/components/instructor/events/event-card"
import { CreateEventModal } from "@/components/instructor/events/create-event-modal"

export default async function InstructorEventsPage() {
  const events = await getInstructorEvents()

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Free Events & Workshops</h1>
          <p className="text-muted-foreground">Manage your lead-generation events.</p>
        </div>
        <CreateEventModal />
      </div>

      {events.length === 0 ? (
        <div className="text-center p-12 bg-white/5 border border-white/10 rounded-2xl glassmorphism">
          <h3 className="text-xl font-medium mb-2">No events created yet</h3>
          <p className="text-muted-foreground mb-4">Host your first free event to start generating leads.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}
