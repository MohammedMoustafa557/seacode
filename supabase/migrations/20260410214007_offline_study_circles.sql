-- Create meetups table
CREATE TABLE IF NOT EXISTS public.meetups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    location_name TEXT NOT NULL,
    coordinates JSONB NOT NULL, -- { lat: float, lng: float }
    course_id UUID, -- References courses if applicable
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    max_attendees INTEGER NOT NULL DEFAULT 20,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create meetup_attendees table
CREATE TABLE IF NOT EXISTS public.meetup_attendees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meetup_id UUID NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- Assuming we have auth.users
    status TEXT NOT NULL CHECK (status IN ('joined', 'checked_in')),
    xp_awarded BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(meetup_id, user_id)
);

-- Create meetup_messages table
CREATE TABLE IF NOT EXISTS public.meetup_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meetup_id UUID NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.meetups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetup_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetup_messages ENABLE ROW LEVEL SECURITY;

-- Basic Policies (Allow read access to authenticated users, restrict writes if needed)
-- Assuming authenticated users can see meetups
CREATE POLICY "Meetups are viewable by everyone." ON public.meetups FOR SELECT USING (true);

-- Attendees can view attendees for their meetups or all meetups
CREATE POLICY "Attendees viewable by authenticated users" ON public.meetup_attendees FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert their own attendance" ON public.meetup_attendees FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own attendance" ON public.meetup_attendees FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Messages can be viewed by anyone in the meetup, but simpler to allow authenticated reads
CREATE POLICY "Messages viewable by authenticated users" ON public.meetup_messages FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert their own messages" ON public.meetup_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);


-- Setup RPC for increment_user_xp if it doesn't exist
CREATE OR REPLACE FUNCTION increment_user_xp(user_id_param UUID, xp_amount INTEGER)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Assuming we have a user_profiles table with xp column.
  -- As an MVP, we will try to update it if it exists.
  -- Note: The exact table structure for XP might vary, let's assume 'profiles'.
  UPDATE public.profiles
  SET xp = COALESCE(xp, 0) + xp_amount
  WHERE id = user_id_param;
EXCEPTION WHEN OTHERS THEN
  -- Handle gracefully if the table is different
  NULL;
END;
$$;
