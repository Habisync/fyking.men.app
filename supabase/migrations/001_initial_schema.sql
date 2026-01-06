-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  bio TEXT,
  avatar_url TEXT,
  location TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'prefer-not-to-say')),
  seeking TEXT CHECK (seeking IN ('male', 'female', 'everyone', 'prefer-not-to-say')),
  interests TEXT[],
  occupation TEXT,
  education TEXT,
  height INTEGER,
  smoking TEXT CHECK (smoking IN ('never', 'sometimes', 'regularly', 'prefer-not-to-say')),
  drinking TEXT CHECK (drinking IN ('never', 'sometimes', 'regularly', 'prefer-not-to-say')),
  religion TEXT,
  political_views TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  last_active TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create user_matches table for storing matches/likes
CREATE TABLE IF NOT EXISTS public.user_matches (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  from_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_type TEXT CHECK (match_type IN ('like', 'pass', 'super_like')) DEFAULT 'like',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(from_user_id, to_user_id)
);

-- Create conversations table
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  participant_1 UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_2 UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(participant_1, participant_2)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT CHECK (message_type IN ('text', 'image', 'system')) DEFAULT 'text',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE
);

-- Create user_photos table
CREATE TABLE IF NOT EXISTS public.user_photos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create user_preferences table
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  age_min INTEGER DEFAULT 18,
  age_max INTEGER DEFAULT 100,
  distance_max INTEGER DEFAULT 50,
  show_me TEXT CHECK (show_me IN ('everyone', 'men', 'women')) DEFAULT 'everyone',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create user_reports table
CREATE TABLE IF NOT EXISTS public.user_reports (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('pending', 'investigating', 'resolved', 'dismissed')) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES auth.users(id)
);

-- Create user_blocks table
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  blocker_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(blocker_id, blocked_user_id)
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('match', 'message', 'like', 'system')) NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  data JSONB,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS profiles_location_idx ON public.profiles USING GIST (point(longitude, latitude));
CREATE INDEX IF NOT EXISTS profiles_gender_idx ON public.profiles(gender);
CREATE INDEX IF NOT EXISTS profiles_seeking_idx ON public.profiles(seeking);
CREATE INDEX IF NOT EXISTS user_matches_from_user_idx ON public.user_matches(from_user_id);
CREATE INDEX IF NOT EXISTS user_matches_to_user_idx ON public.user_matches(to_user_id);
CREATE INDEX IF NOT EXISTS conversations_participant_1_idx ON public.conversations(participant_1);
CREATE INDEX IF NOT EXISTS conversations_participant_2_idx ON public.conversations(participant_2);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS messages_sender_idx ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS user_photos_user_idx ON public.user_photos(user_id);

-- Row Level Security (RLS) Policies

-- Profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can view all profiles for matching, but only edit their own
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- User matches table
ALTER TABLE public.user_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own matches" ON public.user_matches
  FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "Users can create matches" ON public.user_matches
  FOR INSERT WITH CHECK (auth.uid() = from_user_id);

-- Conversations table
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own conversations" ON public.conversations
  FOR SELECT USING (auth.uid() = participant_1 OR auth.uid() = participant_2);

CREATE POLICY "Users can create conversations" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() = participant_1);

-- Messages table
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations
      WHERE id = conversation_id
      AND (participant_1 = auth.uid() OR participant_2 = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their conversations" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.conversations
      WHERE id = conversation_id
      AND (participant_1 = auth.uid() OR participant_2 = auth.uid())
    )
  );

-- User photos table
ALTER TABLE public.user_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all photos" ON public.user_photos
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their own photos" ON public.user_photos
  FOR ALL USING (auth.uid() = user_id);

-- User preferences table
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- User reports table
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports" ON public.user_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can view all reports" ON public.user_reports
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

-- User blocks table
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own blocks" ON public.user_blocks
  FOR ALL USING (auth.uid() = blocker_id);

-- Notifications table
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own notifications" ON public.notifications
  FOR ALL USING (auth.uid() = user_id);

-- Functions for matching logic

-- Function to calculate distance between two points
CREATE OR REPLACE FUNCTION calculate_distance(lat1 float, lng1 float, lat2 float, lng2 float)
RETURNS float AS $$
DECLARE
  dlat float;
  dlng float;
  a float;
  c float;
  earth_radius float := 6371; -- km
BEGIN
  dlat := radians(lat2 - lat1);
  dlng := radians(lng2 - lng1);
  a := sin(dlat/2)^2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng/2)^2;
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  RETURN earth_radius * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get potential matches for a user
CREATE OR REPLACE FUNCTION get_potential_matches(user_id UUID, limit_count INTEGER DEFAULT 20)
RETURNS TABLE (
  profile_id UUID,
  full_name TEXT,
  avatar_url TEXT,
  age INTEGER,
  distance FLOAT,
  compatibility_score INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    EXTRACT(YEAR FROM AGE(p.date_of_birth))::INTEGER as age,
    calculate_distance(up.latitude, up.longitude, p.latitude, p.longitude) as distance,
    (RANDOM() * 100)::INTEGER as compatibility_score -- Placeholder for actual compatibility algorithm
  FROM
    public.profiles p
  CROSS JOIN
    public.user_preferences up
  WHERE
    p.id != user_id
    AND up.user_id = user_id
    AND p.onboarding_completed = true
    AND NOT EXISTS (
      SELECT 1 FROM public.user_matches um
      WHERE (um.from_user_id = user_id AND um.to_user_id = p.id)
         OR (um.from_user_id = p.id AND um.to_user_id = user_id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks ub
      WHERE (ub.blocker_id = user_id AND ub.blocked_user_id = p.id)
         OR (ub.blocker_id = p.id AND ub.blocked_user_id = user_id)
    )
    AND (p.gender = up.show_me OR up.show_me = 'everyone')
    AND EXTRACT(YEAR FROM AGE(p.date_of_birth)) BETWEEN up.age_min AND up.age_max
    AND calculate_distance(up.latitude, up.longitude, p.latitude, p.longitude) <= up.distance_max
  ORDER BY
    compatibility_score DESC,
    distance ASC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create a match
CREATE OR REPLACE FUNCTION create_match(from_user UUID, to_user UUID, match_type TEXT DEFAULT 'like')
RETURNS JSON AS $$
DECLARE
  result JSON;
  is_mutual BOOLEAN;
BEGIN
  -- Insert or update the match
  INSERT INTO public.user_matches (from_user_id, to_user_id, match_type)
  VALUES (from_user, to_user, match_type)
  ON CONFLICT (from_user_id, to_user_id)
  DO UPDATE SET match_type = EXCLUDED.match_type, created_at = NOW();

  -- Check if it's a mutual match
  SELECT EXISTS(
    SELECT 1 FROM public.user_matches
    WHERE from_user_id = to_user AND to_user_id = from_user
    AND match_type IN ('like', 'super_like')
  ) INTO is_mutual;

  IF is_mutual THEN
    -- Create conversation if it doesn't exist
    INSERT INTO public.conversations (participant_1, participant_2)
    VALUES (LEAST(from_user, to_user), GREATEST(from_user, to_user))
    ON CONFLICT (participant_1, participant_2) DO NOTHING;

    -- Create match notifications
    INSERT INTO public.notifications (user_id, type, title, content)
    VALUES
      (from_user, 'match', 'New Match!', 'You have a new match! Start a conversation.'),
      (to_user, 'match', 'New Match!', 'You have a new match! Start a conversation.');
  ELSE
    -- Create like notification
    INSERT INTO public.notifications (user_id, type, title, content)
    VALUES (to_user, 'like', 'Someone likes you!', 'Someone liked your profile.');
  END IF;

  result := json_build_object(
    'success', true,
    'is_mutual', is_mutual,
    'match_type', match_type
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();