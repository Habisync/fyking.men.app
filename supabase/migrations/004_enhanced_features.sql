-- Enhanced Supabase Features Migration
-- Adds: real-time presence, storage buckets, advanced functions, edge function support

-- ===========================================
-- ENHANCED PROFILES WITH LOCATION
-- ===========================================
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS premium_tier TEXT CHECK (premium_tier IN ('free', 'basic', 'gold', 'platinum')) DEFAULT 'free',
ADD COLUMN IF NOT EXISTS verification_status TEXT CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')) DEFAULT 'unverified',
ADD COLUMN IF NOT EXISTS profile_completion INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS push_token TEXT,
ADD COLUMN IF NOT EXISTS fcm_token TEXT;

-- ===========================================
-- ENHANCED MESSAGES WITH MEDIA SUPPORT
-- ===========================================
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS media_url TEXT,
ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN ('image', 'video', 'audio', 'gif', 'sticker')),
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES public.messages(id),
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS reactions JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;

-- ===========================================
-- CHAT TYPING INDICATORS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.typing_indicators (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_typing BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(conversation_id, user_id)
);

ALTER TABLE public.typing_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view typing in their conversations" ON public.typing_indicators
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.participant_1 = auth.uid() OR c.participant_2 = auth.uid())
    )
  );

CREATE POLICY "Users can update their own typing" ON public.typing_indicators
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- MESSAGE REACTIONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, user_id, emoji)
);

ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view reactions in their conversations" ON public.message_reactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.messages m
      JOIN public.conversations c ON m.conversation_id = c.id
      WHERE m.id = message_id
      AND (c.participant_1 = auth.uid() OR c.participant_2 = auth.uid())
    )
  );

CREATE POLICY "Users can add reactions" ON public.message_reactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their reactions" ON public.message_reactions
  FOR DELETE USING (auth.uid() = user_id);

-- ===========================================
-- USER STORIES TABLE (Like Instagram/Snapchat)
-- ===========================================
CREATE TABLE IF NOT EXISTS public.user_stories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT CHECK (media_type IN ('image', 'video')) DEFAULT 'image',
  thumbnail_url TEXT,
  caption TEXT,
  duration INTEGER DEFAULT 5, -- seconds
  views_count INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

ALTER TABLE public.user_stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view active stories" ON public.user_stories
  FOR SELECT USING (is_active = true AND expires_at > NOW());

CREATE POLICY "Users can manage their stories" ON public.user_stories
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- STORY VIEWS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.story_views (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  story_id UUID REFERENCES public.user_stories(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(story_id, viewer_id)
);

ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Story owners can view who viewed" ON public.story_views
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_stories s
      WHERE s.id = story_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can record their views" ON public.story_views
  FOR INSERT WITH CHECK (auth.uid() = viewer_id);

-- ===========================================
-- PROFILE VISITORS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.profile_visitors (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  visitor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  visited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(profile_id, visitor_id)
);

ALTER TABLE public.profile_visitors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can see who visited their profile" ON public.profile_visitors
  FOR SELECT USING (auth.uid() = profile_id);

CREATE POLICY "Users can record visits" ON public.profile_visitors
  FOR INSERT WITH CHECK (auth.uid() = visitor_id);

-- ===========================================
-- GIFTS/VIRTUAL ITEMS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.virtual_gifts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0, -- in coins/credits
  category TEXT CHECK (category IN ('flowers', 'drinks', 'romantic', 'fun', 'premium')) DEFAULT 'fun',
  is_animated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sent_gifts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  gift_id UUID REFERENCES public.virtual_gifts(id),
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT,
  is_anonymous BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.sent_gifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view gifts they sent or received" ON public.sent_gifts
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send gifts" ON public.sent_gifts
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- ===========================================
-- USER COINS/CREDITS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.user_credits (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  coins INTEGER DEFAULT 0,
  premium_coins INTEGER DEFAULT 0,
  last_daily_claim TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.user_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own credits" ON public.user_credits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own credits" ON public.user_credits
  FOR UPDATE USING (auth.uid() = user_id);

-- ===========================================
-- ADVANCED MATCHING ALGORITHM TABLES
-- ===========================================
CREATE TABLE IF NOT EXISTS public.user_interests_expanded (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  interest_category TEXT NOT NULL,
  interest_name TEXT NOT NULL,
  interest_level INTEGER CHECK (interest_level BETWEEN 1 AND 5) DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, interest_name)
);

ALTER TABLE public.user_interests_expanded ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all interests" ON public.user_interests_expanded
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their interests" ON public.user_interests_expanded
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- ICEBREAKER QUESTIONS
-- ===========================================
CREATE TABLE IF NOT EXISTS public.icebreaker_questions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  question TEXT NOT NULL,
  category TEXT CHECK (category IN ('fun', 'deep', 'flirty', 'random', 'would_you_rather')) DEFAULT 'fun',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_icebreaker_answers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.icebreaker_questions(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  is_visible BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);

ALTER TABLE public.user_icebreaker_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view visible answers" ON public.user_icebreaker_answers
  FOR SELECT USING (is_visible = true);

CREATE POLICY "Users can manage their answers" ON public.user_icebreaker_answers
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- EVENTS/MEETUPS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  creator_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT CHECK (event_type IN ('meetup', 'party', 'speed_dating', 'activity', 'virtual')) DEFAULT 'meetup',
  location_name TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  virtual_link TEXT,
  max_attendees INTEGER,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  cover_image TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  status TEXT CHECK (status IN ('draft', 'published', 'cancelled', 'completed')) DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_attendees (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('interested', 'going', 'maybe', 'not_going')) DEFAULT 'interested',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public events" ON public.events
  FOR SELECT USING (is_public = true OR creator_id = auth.uid());

CREATE POLICY "Users can create events" ON public.events
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their events" ON public.events
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Users can view attendees of public events" ON public.event_attendees
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND (e.is_public = true OR e.creator_id = auth.uid())
    )
  );

CREATE POLICY "Users can manage their attendance" ON public.event_attendees
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- ADVANCED FUNCTIONS
-- ===========================================

-- Function to calculate compatibility score
CREATE OR REPLACE FUNCTION calculate_compatibility(user1_id UUID, user2_id UUID)
RETURNS INTEGER AS $$
DECLARE
  score INTEGER := 0;
  shared_interests INTEGER;
  distance_km FLOAT;
  user1_profile RECORD;
  user2_profile RECORD;
BEGIN
  -- Get profiles
  SELECT * INTO user1_profile FROM public.profiles WHERE id = user1_id;
  SELECT * INTO user2_profile FROM public.profiles WHERE id = user2_id;
  
  IF user1_profile IS NULL OR user2_profile IS NULL THEN
    RETURN 0;
  END IF;

  -- Shared interests (up to 30 points)
  SELECT COUNT(*) INTO shared_interests
  FROM public.user_interests_expanded ui1
  JOIN public.user_interests_expanded ui2 ON ui1.interest_name = ui2.interest_name
  WHERE ui1.user_id = user1_id AND ui2.user_id = user2_id;
  
  score := score + LEAST(shared_interests * 6, 30);

  -- Distance bonus (up to 20 points - closer = more points)
  IF user1_profile.latitude IS NOT NULL AND user2_profile.latitude IS NOT NULL THEN
    distance_km := calculate_distance(
      user1_profile.latitude, user1_profile.longitude,
      user2_profile.latitude, user2_profile.longitude
    );
    IF distance_km < 5 THEN
      score := score + 20;
    ELSIF distance_km < 15 THEN
      score := score + 15;
    ELSIF distance_km < 30 THEN
      score := score + 10;
    ELSIF distance_km < 50 THEN
      score := score + 5;
    END IF;
  END IF;

  -- Same interests categories (up to 20 points)
  SELECT COUNT(DISTINCT ui1.interest_category) INTO shared_interests
  FROM public.user_interests_expanded ui1
  JOIN public.user_interests_expanded ui2 ON ui1.interest_category = ui2.interest_category
  WHERE ui1.user_id = user1_id AND ui2.user_id = user2_id;
  
  score := score + LEAST(shared_interests * 4, 20);

  -- Profile completion bonus (up to 10 points)
  score := score + (user2_profile.profile_completion / 10);

  -- Verification bonus (10 points)
  IF user2_profile.verification_status = 'verified' THEN
    score := score + 10;
  END IF;

  -- Activity bonus - online or recently active (up to 10 points)
  IF user2_profile.is_online THEN
    score := score + 10;
  ELSIF user2_profile.last_seen_at > NOW() - INTERVAL '1 hour' THEN
    score := score + 7;
  ELSIF user2_profile.last_seen_at > NOW() - INTERVAL '24 hours' THEN
    score := score + 3;
  END IF;

  RETURN LEAST(score, 100);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to get nearby users with compatibility
CREATE OR REPLACE FUNCTION discover_nearby_users(
  p_user_id UUID,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_radius_miles INTEGER DEFAULT 25,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  user_id UUID,
  full_name TEXT,
  avatar_url TEXT,
  age INTEGER,
  bio TEXT,
  distance_miles FLOAT,
  compatibility INTEGER,
  is_online BOOLEAN,
  last_active TEXT,
  photos JSONB
) AS $$
BEGIN
  RETURN QUERY
  WITH user_prefs AS (
    SELECT * FROM public.user_preferences WHERE user_id = p_user_id
  )
  SELECT
    p.id AS user_id,
    p.full_name,
    p.avatar_url,
    EXTRACT(YEAR FROM AGE(p.date_of_birth))::INTEGER AS age,
    p.bio,
    (calculate_distance(p_latitude, p_longitude, p.latitude, p.longitude) * 0.621371)::FLOAT AS distance_miles,
    calculate_compatibility(p_user_id, p.id) AS compatibility,
    p.is_online,
    CASE 
      WHEN p.is_online THEN 'Online'
      WHEN p.last_seen_at > NOW() - INTERVAL '1 hour' THEN 'Active recently'
      WHEN p.last_seen_at > NOW() - INTERVAL '24 hours' THEN 'Active today'
      ELSE 'Active this week'
    END AS last_active,
    (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('url', ph.photo_url, 'is_primary', ph.is_primary) ORDER BY ph.order_index), '[]'::JSONB)
      FROM public.user_photos ph WHERE ph.user_id = p.id
    ) AS photos
  FROM public.profiles p
  CROSS JOIN user_prefs up
  WHERE
    p.id != p_user_id
    AND p.onboarding_completed = true
    AND p.latitude IS NOT NULL
    AND p.longitude IS NOT NULL
    AND calculate_distance(p_latitude, p_longitude, p.latitude, p.longitude) * 0.621371 <= p_radius_miles
    -- Respect user preferences
    AND (up.show_me = 'everyone' OR p.gender = up.show_me)
    AND EXTRACT(YEAR FROM AGE(p.date_of_birth)) BETWEEN COALESCE(up.age_min, 18) AND COALESCE(up.age_max, 100)
    -- Exclude already matched/blocked users
    AND NOT EXISTS (
      SELECT 1 FROM public.user_matches um
      WHERE um.from_user_id = p_user_id AND um.to_user_id = p.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks ub
      WHERE (ub.blocker_id = p_user_id AND ub.blocked_user_id = p.id)
         OR (ub.blocker_id = p.id AND ub.blocked_user_id = p_user_id)
    )
  ORDER BY
    p.is_online DESC,
    calculate_compatibility(p_user_id, p.id) DESC,
    distance_miles ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Function to send message with media
CREATE OR REPLACE FUNCTION send_message(
  p_conversation_id UUID,
  p_sender_id UUID,
  p_content TEXT,
  p_message_type TEXT DEFAULT 'text',
  p_media_url TEXT DEFAULT NULL,
  p_media_type TEXT DEFAULT NULL,
  p_reply_to_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  new_message_id UUID;
BEGIN
  -- Verify sender is in conversation
  IF NOT EXISTS (
    SELECT 1 FROM public.conversations
    WHERE id = p_conversation_id
    AND (participant_1 = p_sender_id OR participant_2 = p_sender_id)
  ) THEN
    RAISE EXCEPTION 'User is not a participant of this conversation';
  END IF;

  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    content,
    message_type,
    media_url,
    media_type,
    reply_to_id
  ) VALUES (
    p_conversation_id,
    p_sender_id,
    p_content,
    p_message_type,
    p_media_url,
    p_media_type,
    p_reply_to_id
  ) RETURNING id INTO new_message_id;

  -- Update conversation last_message_at
  UPDATE public.conversations
  SET last_message_at = NOW()
  WHERE id = p_conversation_id;

  RETURN new_message_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update online status
CREATE OR REPLACE FUNCTION update_online_status(p_user_id UUID, p_is_online BOOLEAN)
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles
  SET 
    is_online = p_is_online,
    last_seen_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to claim daily coins
CREATE OR REPLACE FUNCTION claim_daily_coins(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  current_credits RECORD;
  coins_to_add INTEGER := 10;
BEGIN
  SELECT * INTO current_credits FROM public.user_credits WHERE user_id = p_user_id;
  
  IF current_credits IS NULL THEN
    INSERT INTO public.user_credits (user_id, coins, last_daily_claim)
    VALUES (p_user_id, coins_to_add, NOW());
    RETURN jsonb_build_object('success', true, 'coins_added', coins_to_add, 'total_coins', coins_to_add);
  END IF;
  
  IF current_credits.last_daily_claim IS NOT NULL 
     AND current_credits.last_daily_claim > NOW() - INTERVAL '24 hours' THEN
    RETURN jsonb_build_object('success', false, 'message', 'Already claimed today', 'next_claim', current_credits.last_daily_claim + INTERVAL '24 hours');
  END IF;
  
  UPDATE public.user_credits
  SET coins = coins + coins_to_add, last_daily_claim = NOW(), updated_at = NOW()
  WHERE user_id = p_user_id;
  
  RETURN jsonb_build_object('success', true, 'coins_added', coins_to_add, 'total_coins', current_credits.coins + coins_to_add);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- REALTIME SUBSCRIPTIONS SETUP
-- ===========================================

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- ===========================================
-- STORAGE BUCKETS (Run in Supabase Dashboard)
-- ===========================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('photos', 'photos', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('chat-media', 'chat-media', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('stories', 'stories', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('verification', 'verification', false);

-- ===========================================
-- INDEXES FOR PERFORMANCE
-- ===========================================
CREATE INDEX IF NOT EXISTS idx_profiles_location ON public.profiles(latitude, longitude) WHERE latitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_online ON public.profiles(is_online, last_seen_at);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_user_active ON public.user_stories(user_id, is_active, expires_at);
CREATE INDEX IF NOT EXISTS idx_events_start_time ON public.events(start_time) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC) WHERE read_at IS NULL;

-- ===========================================
-- SEED DATA FOR VIRTUAL GIFTS
-- ===========================================
INSERT INTO public.virtual_gifts (name, description, icon_url, price, category, is_animated) VALUES
('Rose', 'A beautiful red rose', '/gifts/rose.png', 5, 'flowers', false),
('Bouquet', 'A stunning bouquet of flowers', '/gifts/bouquet.png', 25, 'flowers', true),
('Coffee', 'Coffee for a great conversation', '/gifts/coffee.png', 3, 'drinks', false),
('Champagne', 'Celebrate with champagne', '/gifts/champagne.png', 50, 'drinks', true),
('Heart', 'Show your love', '/gifts/heart.png', 10, 'romantic', true),
('Diamond Ring', 'The ultimate gift', '/gifts/ring.png', 500, 'premium', true),
('Teddy Bear', 'Cute and cuddly', '/gifts/teddy.png', 20, 'romantic', false),
('Pizza', 'Who doesnt love pizza?', '/gifts/pizza.png', 5, 'fun', false),
('Star', 'Youre a star!', '/gifts/star.png', 15, 'fun', true),
('Crown', 'For royalty only', '/gifts/crown.png', 100, 'premium', true)
ON CONFLICT DO NOTHING;

-- ===========================================
-- SEED DATA FOR ICEBREAKER QUESTIONS
-- ===========================================
INSERT INTO public.icebreaker_questions (question, category) VALUES
('Whats your go-to karaoke song?', 'fun'),
('If you could have dinner with anyone, dead or alive, who would it be?', 'deep'),
('Whats the most spontaneous thing youve ever done?', 'fun'),
('What makes you laugh the hardest?', 'fun'),
('Whats your love language?', 'romantic'),
('Beach vacation or mountain getaway?', 'would_you_rather'),
('Coffee date or dinner date?', 'would_you_rather'),
('Whats a deal-breaker for you in a relationship?', 'deep'),
('Whats your most controversial opinion?', 'fun'),
('What song would be the soundtrack to your life?', 'fun'),
('Are you a morning person or night owl?', 'fun'),
('Whats on your bucket list?', 'deep'),
('Describe your perfect Sunday', 'fun'),
('What do you value most in a partner?', 'deep'),
('Netflix night in or dancing night out?', 'would_you_rather')
ON CONFLICT DO NOTHING;
