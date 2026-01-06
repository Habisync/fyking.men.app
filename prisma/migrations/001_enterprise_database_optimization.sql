-- Enterprise PostGIS Extension Setup
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Enterprise Database Indexes for Million-Times Performance

-- Users table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_location ON users USING GIST (
  ST_Point(longitude, latitude)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_online ON users (is_online) WHERE isOnline = true;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_last_seen ON users (last_seen DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_auth_provider ON users (auth_provider, auth_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_subscription ON users (subscription_tier, subscription_ends);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_interests_gin ON users USING GIN (interests);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_demographics ON users (gender, seeking_gender, age_range);

-- Messages table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_conversation_time ON messages (conversation_id, created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_sender_receiver ON messages (sender_id, receiver_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_unread ON messages (receiver_id, read_at) WHERE read_at IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_ai_features ON messages (is_ai_generated) WHERE is_ai_generated = true;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_content_search ON messages USING GIN (to_tsvector('english', content));

-- Conversations table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_conversations_participants ON conversations USING GIN (participants);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_conversations_last_message ON conversations (last_message_at DESC NULLS LAST);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_conversations_message_count ON conversations (message_count DESC);

-- Events table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_location ON events USING GIST (
  ST_Point(longitude, latitude)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_time ON events (start_time, end_time);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_category ON events (category);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_organizer ON events (organizer_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_public ON events (is_public, requires_approval);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_tags_gin ON events USING GIN (tags);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_capacity ON events (current_count, max_attendees) WHERE max_attendees IS NOT NULL;

-- Event attendees indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_event_attendees_event_status ON event_attendees (event_id, status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_event_attendees_user_status ON event_attendees (user_id, status);
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_event_attendees_unique ON event_attendees (event_id, user_id);

-- Profile views indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_profile_views_viewer_time ON profile_views (viewer_id, created_at DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_profile_views_viewed_time ON profile_views (viewed_id, created_at DESC);
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_profile_views_unique ON profile_views (viewer_id, viewed_id);

-- Matches indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_matches_user1_strength ON matches (user1_id, strength DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_matches_user2_strength ON matches (user2_id, strength DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_matches_type_created ON matches (match_type, created_at DESC);
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_matches_unique ON matches (user1_id, user2_id);

-- Blocks indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_blocks_blocker ON blocks (blocker_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_blocks_blocked ON blocks (blocked_id);
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_blocks_unique ON blocks (blocker_id, blocked_id);

-- Reports indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_status ON reports (status, created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_reporter ON reports (reporter_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_reported ON reports (reported_id);

-- Enterprise Row Level Security (RLS) Policies

-- Users table RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view public profiles" ON users
  FOR SELECT USING (
    subscription_tier = 'FREE' OR 
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM matches 
      WHERE (user1_id = auth.uid() AND user2_id = id) OR
            (user2_id = auth.uid() AND user1_id = id)
    )
  );

-- Messages table RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own messages" ON messages
  FOR SELECT USING (
    sender_id = auth.uid() OR receiver_id = auth.uid()
  );

CREATE POLICY "Users can send messages" ON messages
  FOR INSERT WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update own sent messages" ON messages
  FOR UPDATE USING (sender_id = auth.uid());

-- Conversations table RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations" ON conversations
  FOR SELECT USING (participants @> ARRAY[auth.uid()]);

CREATE POLICY "Users can create conversations" ON conversations
  FOR INSERT WITH CHECK (participants @> ARRAY[auth.uid()]);

-- Events table RLS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public events" ON events
  FOR SELECT USING (is_public = true);

CREATE POLICY "Users can view own events" ON events
  FOR SELECT USING (organizer_id = auth.uid());

CREATE POLICY "Users can create events" ON events
  FOR INSERT WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Users can update own events" ON events
  FOR UPDATE USING (organizer_id = auth.uid());

-- Event attendees table RLS
ALTER TABLE event_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view event attendees" ON event_attendees
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM events 
      WHERE id = event_id AND organizer_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own attendance" ON event_attendees
  FOR ALL USING (user_id = auth.uid());

-- Enterprise Database Functions

-- Function to calculate distance between users
CREATE OR REPLACE FUNCTION calculate_distance(
  user1_lat FLOAT, user1_lng FLOAT,
  user2_lat FLOAT, user2_lng FLOAT
) RETURNS FLOAT AS $$
BEGIN
  RETURN ST_Distance(
    ST_Point(user1_lng, user1_lat)::geography,
    ST_Point(user2_lng, user2_lat)::geography
  ) / 1609.34; -- Convert meters to miles
END;
$$ LANGUAGE plpgsql;

-- Function to find nearby users
CREATE OR REPLACE FUNCTION find_nearby_users(
  user_lat FLOAT, 
  user_lng FLOAT, 
  max_distance_miles FLOAT DEFAULT 50
) RETURNS TABLE (
  user_id VARCHAR,
  distance_miles FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    ST_Distance(
      ST_Point(u.longitude, u.latitude)::geography,
      ST_Point(user_lng, user_lat)::geography
    ) / 1609.34 as distance_miles
  FROM users u
  WHERE u.latitude IS NOT NULL 
    AND u.longitude IS NOT NULL
    AND ST_DWithin(
      ST_Point(u.longitude, u.latitude)::geography,
      ST_Point(user_lng, user_lat)::geography,
      max_distance_miles * 1609.34
    )
    AND u.id != auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM blocks b 
      WHERE (b.blocker_id = auth.uid() AND b.blocked_id = u.id) OR
            (b.blocker_id = u.id AND b.blocked_id = auth.uid())
    )
  ORDER BY distance_miles;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment message count
CREATE OR REPLACE FUNCTION increment_message_count(conversation_uuid UUID) RETURNS VOID AS $$
BEGIN
  UPDATE conversations 
  SET message_count = message_count + 1,
      last_message_at = NOW(),
      updated_at = NOW()
  WHERE id = conversation_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to update user online status
CREATE OR REPLACE FUNCTION update_user_online_status(user_uuid UUID, online_status BOOLEAN) RETURNS VOID AS $$
BEGIN
  UPDATE users 
  SET is_online = online_status,
      last_seen = NOW(),
      updated_at = NOW()
  WHERE id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to get conversation statistics
CREATE OR REPLACE FUNCTION get_conversation_stats(conversation_uuid UUID) RETURNS JSON AS $$
DECLARE
  stats JSON;
BEGIN
  SELECT json_build_object(
    'message_count', COUNT(*),
    'last_message', MAX(created_at),
    'unread_count', COUNT(*) FILTER (WHERE read_at IS NULL),
    'participants', participants
  ) INTO stats
  FROM conversations c
  LEFT JOIN messages m ON c.id = m.conversation_id
  WHERE c.id = conversation_uuid
  GROUP BY c.id;
  
  RETURN stats;
END;
$$ LANGUAGE plpgsql;

-- Enterprise Triggers

-- Trigger to automatically update conversation metadata
CREATE OR REPLACE FUNCTION update_conversation_trigger() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE conversations 
    SET message_count = message_count + 1,
        last_message_at = NEW.created_at,
        updated_at = NOW()
    WHERE id = NEW.conversation_id;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER conversation_update_trigger
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_trigger();

-- Trigger to update event attendee count
CREATE OR REPLACE FUNCTION update_event_attendee_count() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE events 
    SET current_count = current_count + 1,
        updated_at = NOW()
    WHERE id = NEW.event_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE events 
    SET current_count = current_count - 1,
        updated_at = NOW()
    WHERE id = OLD.event_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER event_attendee_count_trigger
  AFTER INSERT OR DELETE ON event_attendees
  FOR EACH ROW
  EXECUTE FUNCTION update_event_attendee_count();

-- Enterprise Database Partitions (for high-volume tables)

-- Partition messages by month for better performance
CREATE TABLE messages_partitioned (
  LIKE messages INCLUDING ALL
) PARTITION BY RANGE (created_at);

-- Create monthly partitions (example for current year)
DO $$
DECLARE
  month_date DATE;
  start_date DATE;
  end_date DATE;
BEGIN
  FOR month_date IN 
    SELECT generate_series(
      DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months'),
      DATE_TRUNC('month', CURRENT_DATE + INTERVAL '6 months'),
      INTERVAL '1 month'
    )::date
  LOOP
    start_date := DATE_TRUNC('month', month_date);
    end_date := start_date + INTERVAL '1 month';
    
    EXECUTE format('CREATE TABLE IF NOT EXISTS messages_%s PARTITION OF messages_partitioned FOR VALUES FROM (%L) TO (%L)',
                   to_char(start_date, 'YYYY_MM'),
                   start_date,
                   end_date);
  END LOOP;
END $$;

-- Enterprise Materialized Views for Analytics

-- Materialized view for user engagement metrics
CREATE MATERIALIZED VIEW user_engagement_metrics AS
SELECT 
  u.id as user_id,
  u.name,
  COUNT(DISTINCT c.id) as conversation_count,
  COUNT(DISTINCT m.id) as message_count,
  COUNT(DISTINCT ea.event_id) as events_attended,
  COUNT(DISTINCT pv.viewer_id) as profile_views,
  MAX(m.created_at) as last_message_date,
  MAX(ea.created_at) as last_event_date
FROM users u
LEFT JOIN conversations c ON u.id = ANY(c.participants)
LEFT JOIN messages m ON (m.sender_id = u.id OR m.receiver_id = u.id)
LEFT JOIN event_attendees ea ON u.id = ea.user_id
LEFT JOIN profile_views pv ON u.id = pv.viewed_id
GROUP BY u.id, u.name;

CREATE UNIQUE INDEX idx_user_engagement_metrics_user_id ON user_engagement_metrics (user_id);

-- Function to refresh materialized views
CREATE OR REPLACE FUNCTION refresh_analytics() RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY user_engagement_metrics;
END;
$$ LANGUAGE plpgsql;

-- Schedule refresh (requires pg_cron extension)
-- SELECT cron.schedule('refresh-analytics', '0 */6 * * *', 'SELECT refresh_analytics();');

-- Enterprise Database Configuration

-- Set up connection pooling and performance settings
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements, auto_explain';
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
ALTER SYSTEM SET random_page_cost = 1.1;
ALTER SYSTEM SET effective_io_concurrency = 200;

-- Enable statement logging for performance monitoring
ALTER SYSTEM SET log_statement = 'mod';
ALTER SYSTEM SET log_min_duration_statement = 1000;

COMMIT;
