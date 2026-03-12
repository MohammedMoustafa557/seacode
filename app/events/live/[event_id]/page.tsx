import { getEventById, checkRegistration } from "@/actions/events"
import { notFound } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { LiveEventClient } from "@/components/events/live/live-event-client"

// 🟢 1. تعريف الـ Types عشان TypeScript يفهم إن دول Promises
type Props = {
  params: Promise<{ event_id: string }>;
  searchParams: Promise<{ email?: string }>;
};

export default async function LiveEventPage({ params, searchParams }: Props) {
  // 🟢 2. فك الـ Promise باستخدام await (التحديث الجديد في Next 15)
  const resolvedParams = await params;
  const eventId = resolvedParams.event_id;

  const resolvedSearchParams = await searchParams;
  const emailParam = resolvedSearchParams.email;

  // باقي الكود بتاعك زي ما هو بالظبط
  const event = await getEventById(eventId)

  if (!event) {
    notFound()
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Simple Auth Check: Must be logged in OR provide registered email via search params
  let registration = null
  let isAuthorized = false

  if (user) {
    isAuthorized = true
    // Try to find registration by user ID
    const { data: userReg } = await supabase
        .from("event_registrations")
        .select("*")
        .eq("event_id", eventId)
        .eq("user_id", user.id)
        .single()
    registration = userReg
  } else if (emailParam) {
    registration = await checkRegistration(eventId, emailParam)
    if (registration) {
      isAuthorized = true
    }
  }

  // Instructor is always authorized for their own event
  if (user && event.instructor_id === user.id) {
    isAuthorized = true
    // Fake a registration for the instructor to enter
    registration = {
      id: "instructor-override",
      guest_name: event.instructor?.full_name || "Instructor",
      attended: true
    }
  }

  if (!isAuthorized) {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 rounded-[2rem] bg-white/5 border border-white/10 glassmorphism text-center space-y-6">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground">
              You must be registered for this event to join the live session.
            </p>
            <form action="" method="get" className="space-y-4 text-left">
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">Enter your registered email:</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    className="w-full flex h-10 rounded-xl border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="john@example.com"
                />
              </div>
              <button type="submit" className="w-full inline-flex items-center justify-center rounded-xl text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                Verify Registration
              </button>
            </form>
            <div className="pt-4 border-t border-white/10 text-sm">
              Not registered? <a href="/events" className="text-primary hover:underline">Register here</a>.
            </div>
          </div>
        </div>
    )
  }

  return <LiveEventClient event={event} registration={registration} />
}