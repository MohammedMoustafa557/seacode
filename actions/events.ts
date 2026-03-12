"use server"

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// Helper to get an admin client to bypass RLS for specific operations like guest registration updates
function getAdminClient() {
  return createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function createEvent(formData: FormData) {
  const supabase = await createClient()

  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    throw new Error("Unauthorized")
  }

  // Verify instructor role
  const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

  if (profile?.role !== "instructor" && profile?.role !== "admin") {
    throw new Error("Only instructors can create events")
  }

  const title = formData.get("title") as string
  const description = formData.get("description") as string
  const cover_image = formData.get("cover_image") as string || ""
  const scheduled_at = formData.get("scheduled_at") as string
  const level = formData.get("level") as "Beginner" | "Intermediate" | "Advanced"
  const max_attendees = parseInt(formData.get("max_attendees") as string, 10)

  if (!title || !scheduled_at || !level) {
    throw new Error("Missing required fields")
  }

  const { data, error } = await supabase
      .from("events")
      .insert({
        instructor_id: user.id,
        title,
        description,
        cover_image,
        scheduled_at,
        level,
        max_attendees: isNaN(max_attendees) ? null : max_attendees,
        status: "upcoming"
      })
      .select()
      .single()

  if (error) {
    console.error("Error creating event:", error)
    throw new Error("Failed to create event")
  }

  revalidatePath("/instructor/events")
  revalidatePath("/events")

  return data
}

export async function getInstructorEvents() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Unauthorized")
  }

  const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("instructor_id", user.id)
      .order("scheduled_at", { ascending: false })

  if (error) {
    console.error("Error fetching instructor events:", error)
    throw new Error("Failed to fetch events")
  }

  return data
}

export async function getUpcomingEvents() {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase
        .from("events")
        .select("*, instructor:instructor_id(id, full_name, avatar_url), registrations:event_registrations(count)")
        .eq("status", "upcoming")
        .order("scheduled_at", { ascending: true })

    if (error) {
      console.error("Error fetching upcoming events:", error)
      return [] // return empty array if it fails (like when DB is not reachable in dev)
    }

    // Map to include a registrations count to make it easier for UI
    const mappedData = data?.map(event => ({
      ...event,
      _count: {
        registrations: event.registrations?.[0]?.count || 0
      }
    }))

    return mappedData || []
  } catch (error) {
    console.error("Fetch exception:", error)
    return []
  }
}

export async function getEventById(id: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
      .from("events")
      .select("*, instructor:instructor_id(id, full_name, avatar_url)")
      .eq("id", id)
      .single()

  if (error) {
    console.error("Error fetching event by id:", error)
    return null
  }

  return data
}

export async function getEventRegistrations(eventId: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Unauthorized")
  }

  // Check if instructor owns the event
  const { data: event } = await supabase
      .from("events")
      .select("instructor_id")
      .eq("id", eventId)
      .single()

  if (event?.instructor_id !== user.id) {
    // Only allow instructor to see their own registrations
    throw new Error("Unauthorized")
  }

  const { data, error } = await supabase
      .from("event_registrations")
      .select("*")
      .eq("event_id", eventId)
      .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching registrations:", error)
    throw new Error("Failed to fetch registrations")
  }

  return data
}

export async function registerForEvent(formData: FormData) {
  const supabase = await createClient()

  const event_id = formData.get("event_id") as string
  const guest_name = formData.get("guest_name") as string
  const guest_email = formData.get("guest_email") as string
  const guest_phone = formData.get("guest_phone") as string

  if (!event_id || !guest_name || !guest_email) {
    throw new Error("Missing required fields")
  }

  // 🟢 الفحص الذكي: هل الطالب مسجل مسبقاً بنفس الإيميل؟
  const { data: existingReg } = await supabase
      .from("event_registrations")
      .select("id")
      .eq("event_id", event_id)
      .eq("guest_email", guest_email)
      .maybeSingle()

  if (existingReg) {
    throw new Error("لقد قمت بالتسجيل في هذه الورشة مسبقاً! 🎁 لا داعي للتسجيل مرة أخرى.")
  }

  // Try to find if user is logged in
  const { data: { session } } = await supabase.auth.getSession()
  const user_id = session?.user?.id || null

  const { data, error } = await supabase
      .from("event_registrations")
      .insert({
        event_id,
        user_id,
        guest_name,
        guest_email,
        guest_phone: guest_phone || null
      })
      .select()
      .single()

  if (error) {
    console.error("Registration error:", error)
    throw new Error("حدث خطأ أثناء التسجيل، يرجى المحاولة مرة أخرى لاحقاً.")
  }

  revalidatePath(`/events/live/${event_id}`)

  return data
}

export async function startLiveEvent(eventId: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Unauthorized")
  }

  const { data: event } = await supabase
      .from("events")
      .select("instructor_id, status")
      .eq("id", eventId)
      .single()

  if (!event || event.instructor_id !== user.id) {
    throw new Error("Unauthorized")
  }

  if (event.status !== "upcoming") {
    throw new Error("Event is not in upcoming state")
  }

  const livekit_room_id = `event_${eventId}`

  const { data, error } = await supabase
      .from("events")
      .update({
        status: "live",
        livekit_room_id
      })
      .eq("id", eventId)
      .select()
      .single()

  if (error) {
    console.error("Error starting live event:", error)
    throw new Error("Failed to start event")
  }

  revalidatePath("/instructor/events")
  revalidatePath(`/events/live/${eventId}`)

  return data
}

export async function endEvent(eventId: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Unauthorized")
  }

  const { data: event } = await supabase
      .from("events")
      .select("instructor_id, status")
      .eq("id", eventId)
      .single()

  if (!event || event.instructor_id !== user.id) {
    throw new Error("Unauthorized")
  }

  const { data, error } = await supabase
      .from("events")
      .update({
        status: "completed"
      })
      .eq("id", eventId)
      .select()
      .single()

  if (error) {
    console.error("Error ending event:", error)
    throw new Error("Failed to end event")
  }

  revalidatePath("/instructor/events")
  revalidatePath(`/events/live/${eventId}`)

  return data
}

export async function markAttendanceAndRewardXp(registrationId: string) {
  // Use admin client to bypass RLS since users can't update their own registration by default
  const supabaseAdmin = getAdminClient()

  const { data: registration, error: regError } = await supabaseAdmin
      .from("event_registrations")
      .select("user_id, attended")
      .eq("id", registrationId)
      .single()

  if (regError || !registration) {
    console.error("Registration not found:", regError)
    throw new Error("Registration not found")
  }

  if (registration.attended) {
    return { success: true, message: "Already attended" }
  }

  // Update attendance
  const { error: updateError } = await supabaseAdmin
      .from("event_registrations")
      .update({ attended: true })
      .eq("id", registrationId)

  if (updateError) {
    console.error("Error marking attendance:", updateError)
    throw new Error("Failed to mark attendance")
  }

  // Reward XP if user_id exists
  if (registration.user_id) {
    const { error: rpcError } = await supabaseAdmin.rpc('increment_xp', {
      user_id: registration.user_id,
      amount: 50
    })

    if (rpcError) {
      console.error("Error rewarding XP:", rpcError)
      // Don't throw here, just log, since attendance was marked successfully
    }
  }

  return { success: true }
}

export async function checkRegistration(eventId: string, email: string) {
  // Use admin client to allow checking registration via email even if not authenticated
  const supabaseAdmin = getAdminClient()

  const { data, error } = await supabaseAdmin
      .from("event_registrations")
      .select("*")
      .eq("event_id", eventId)
      .eq("guest_email", email)
      .single()

  if (error && error.code !== 'PGRST116') { // not found
    console.error("Error checking registration:", error)
    return null
  }

  return data
}