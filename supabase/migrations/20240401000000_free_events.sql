-- Migration file for Free Events & Workshops

-- Create events table
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instructor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    scheduled_at TIMESTAMPTZ NOT NULL,
    level TEXT CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')) NOT NULL,
    max_attendees INTEGER,
    status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed')),
    livekit_room_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS for events
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Enable realtime for events
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;

-- Create policies for events
-- Public can read upcoming and live events
CREATE POLICY "Public can view upcoming and live events" ON public.events
    FOR SELECT
    USING (status IN ('upcoming', 'live'));

-- Instructors can CRUD their own events
CREATE POLICY "Instructors can manage their own events" ON public.events
    FOR ALL
    USING (auth.uid() = instructor_id);


-- Create event_registrations table
CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    guest_name TEXT NOT NULL,
    guest_email TEXT NOT NULL,
    guest_phone TEXT,
    attended BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(event_id, guest_email) -- Prevent duplicate registrations
);

-- Enable RLS for event_registrations
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Create policies for event_registrations
-- Anyone can insert (register)
CREATE POLICY "Anyone can register for an event" ON public.event_registrations
    FOR INSERT
    WITH CHECK (true);

-- Instructors can read registrations for their events
CREATE POLICY "Instructors can view registrations for their events" ON public.event_registrations
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.events
            WHERE events.id = event_registrations.event_id
            AND events.instructor_id = auth.uid()
        )
    );

-- Users can view their own registration
CREATE POLICY "Users can view their own registration" ON public.event_registrations
    FOR SELECT
    USING (
        (user_id IS NOT NULL AND auth.uid() = user_id)
    );

-- Add increment_xp RPC if not exists
-- NOTE: In case the RPC doesn't exist yet as mentioned in the requirements, adding a basic one.
CREATE OR REPLACE FUNCTION increment_xp(user_id UUID, amount INT)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE public.profiles
  SET xp = COALESCE(xp, 0) + amount
  WHERE id = user_id;
$$;
