-- Advanced Realtime Features Migration
-- Adding 10+ additional realtime capabilities for 15/10 quality

-- 1. TYPING INDICATORS
CREATE TABLE IF NOT EXISTS typing_indicators (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    started_at TIMESTAMP DEFAULT NOW(),
    last_updated TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, conversation_id)
);

-- 2. MESSAGE REACTIONS
CREATE TABLE IF NOT EXISTS message_reactions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction_type TEXT NOT NULL, -- 'like', 'love', 'laugh', 'angry', etc.
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(message_id, user_id, reaction_type)
);

-- 3. MESSAGE READ RECEIPTS
CREATE TABLE IF NOT EXISTS message_reads (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(message_id, user_id)
);

-- 4. PRESENCE TRACKING WITH COUNTS
CREATE TABLE IF NOT EXISTS presence_sessions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL, -- browser tab/device identifier
    status TEXT DEFAULT 'online', -- 'online', 'away', 'busy'
    last_seen TIMESTAMP DEFAULT NOW(),
    metadata JSONB DEFAULT '{}', -- device info, location, etc.
    UNIQUE(user_id, session_id)
);

-- 5. VOICE/VIDEO CALL STATUS
CREATE TABLE IF NOT EXISTS call_sessions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
    initiator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    call_type TEXT NOT NULL, -- 'voice', 'video'
    status TEXT DEFAULT 'ringing', -- 'ringing', 'connected', 'ended'
    started_at TIMESTAMP DEFAULT NOW(),
    ended_at TIMESTAMP,
    participants TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}' -- call quality, duration, etc.
);

-- 6. NOTIFICATION PREFERENCES AND DELIVERY
CREATE TABLE IF NOT EXISTS user_notifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type TEXT NOT NULL, -- 'message', 'match', 'event', etc.
    channel TEXT NOT NULL, -- 'push', 'email', 'sms', 'in_app'
    enabled BOOLEAN DEFAULT true,
    frequency TEXT DEFAULT 'immediate', -- 'immediate', 'hourly', 'daily'
    last_sent TIMESTAMP,
    preferences JSONB DEFAULT '{}'
);

-- 7. ACTIVITY FEEDS
CREATE TABLE IF NOT EXISTS activity_feed (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL, -- 'profile_view', 'message_sent', 'match_found', etc.
    target_id TEXT, -- ID of the target (user, message, etc.)
    target_type TEXT, -- 'user', 'message', 'event', etc.
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    is_public BOOLEAN DEFAULT false
);

-- 8. CONNECTION QUALITY MONITORING
CREATE TABLE IF NOT EXISTS connection_metrics (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    session_id TEXT,
    metric_type TEXT NOT NULL, -- 'latency', 'packet_loss', 'bandwidth'
    value FLOAT NOT NULL,
    timestamp TIMESTAMP DEFAULT NOW(),
    metadata JSONB DEFAULT '{}' -- connection details, location, etc.
);

-- 9. OFFLINE MESSAGE QUEUE
CREATE TABLE IF NOT EXISTS offline_queue (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    priority INTEGER DEFAULT 1, -- 1=low, 5=high
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    processed_at TIMESTAMP,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3
);

-- 10. REAL-TIME MODERATION
CREATE TABLE IF NOT EXISTS moderation_events (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    content_type TEXT NOT NULL, -- 'message', 'profile', 'event'
    content_id TEXT NOT NULL,
    reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    moderator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'investigating', 'resolved'
    severity TEXT DEFAULT 'low', -- 'low', 'medium', 'high', 'critical'
    created_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_typing_indicators_conversation ON typing_indicators(conversation_id, last_updated);
CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reads_message ON message_reads(message_id);
CREATE INDEX IF NOT EXISTS idx_presence_sessions_user ON presence_sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_call_sessions_status ON call_sessions(status, started_at);
CREATE INDEX IF NOT EXISTS idx_activity_feed_user ON activity_feed(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_connection_metrics_user ON connection_metrics(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_offline_queue_user ON offline_queue(user_id, priority DESC, created_at);
CREATE INDEX IF NOT EXISTS idx_moderation_events_status ON moderation_events(status, created_at DESC);

-- Advanced broadcast functions for new features

-- 11. TYPING INDICATOR BROADCAST
CREATE OR REPLACE FUNCTION broadcast_typing_indicator()
RETURNS TRIGGER AS $$
BEGIN
    -- Broadcast typing start/stop to conversation
    PERFORM realtime.broadcast_changes(
        'typing:' || COALESCE(NEW.conversation_id, OLD.conversation_id),
        CASE WHEN TG_OP = 'INSERT' THEN 'typing_started' ELSE 'typing_stopped' END,
        CASE WHEN TG_OP = 'INSERT' THEN 'typing_started' ELSE 'typing_stopped' END,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. REACTION BROADCAST
CREATE OR REPLACE FUNCTION broadcast_message_reaction()
RETURNS TRIGGER AS $$
DECLARE
    conversation_id TEXT;
BEGIN
    -- Get conversation ID from message
    SELECT m.conversation_id INTO conversation_id
    FROM messages m WHERE m.id = COALESCE(NEW.message_id, OLD.message_id);

    IF conversation_id IS NOT NULL THEN
        PERFORM realtime.broadcast_changes(
            'reactions:' || conversation_id,
            CASE WHEN TG_OP = 'INSERT' THEN 'reaction_added' ELSE 'reaction_removed' END,
            CASE WHEN TG_OP = 'INSERT' THEN 'reaction_added' ELSE 'reaction_removed' END,
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            NEW,
            OLD
        );
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. PRESENCE BROADCAST WITH COUNTS
CREATE OR REPLACE FUNCTION broadcast_presence_update()
RETURNS TRIGGER AS $$
DECLARE
    user_count INTEGER;
    online_count INTEGER;
BEGIN
    -- Calculate presence counts
    SELECT COUNT(*) INTO user_count FROM presence_sessions WHERE user_id = COALESCE(NEW.user_id, OLD.user_id);
    SELECT COUNT(*) INTO online_count FROM presence_sessions WHERE status = 'online';

    PERFORM realtime.broadcast_changes(
        'presence:' || COALESCE(NEW.user_id, OLD.user_id),
        'presence_updated',
        'presence_updated',
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        jsonb_build_object(
            'user_id', COALESCE(NEW.user_id, OLD.user_id),
            'session_count', user_count,
            'global_online_count', online_count,
            'status', COALESCE(NEW.status, OLD.status),
            'last_seen', COALESCE(NEW.last_seen, OLD.last_seen)
        ),
        NULL
    );

    -- Also broadcast to global presence channel
    PERFORM realtime.broadcast_changes(
        'presence:global',
        'global_presence_updated',
        'global_presence_updated',
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        jsonb_build_object(
            'total_online', online_count,
            'updated_user', COALESCE(NEW.user_id, OLD.user_id),
            'action', TG_OP
        ),
        NULL
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 14. CALL STATUS BROADCAST
CREATE OR REPLACE FUNCTION broadcast_call_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Broadcast to all call participants
    IF NEW.participants IS NOT NULL AND array_length(NEW.participants, 1) > 0 THEN
        PERFORM realtime.broadcast_changes(
            'calls:' || NEW.id,
            'call_' || NEW.status,
            'call_' || NEW.status,
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            NEW,
            OLD
        );
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 15. ACTIVITY FEED BROADCAST
CREATE OR REPLACE FUNCTION broadcast_activity()
RETURNS TRIGGER AS $$
BEGIN
    -- Broadcast activity to relevant channels
    IF NEW.is_public THEN
        -- Public activities go to discovery feed
        PERFORM realtime.broadcast_changes(
            'activity:discover',
            'activity_created',
            'activity_created',
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            NEW,
            NULL
        );
    ELSE
        -- Private activities go to user-specific channel
        PERFORM realtime.broadcast_changes(
            'activity:' || NEW.user_id,
            'activity_created',
            'activity_created',
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            NEW,
            NULL
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for new features
DROP TRIGGER IF EXISTS typing_indicator_broadcast_trigger ON typing_indicators;
CREATE TRIGGER typing_indicator_broadcast_trigger
    AFTER INSERT OR DELETE ON typing_indicators
    FOR EACH ROW EXECUTE FUNCTION broadcast_typing_indicator();

DROP TRIGGER IF EXISTS message_reaction_broadcast_trigger ON message_reactions;
CREATE TRIGGER message_reaction_broadcast_trigger
    AFTER INSERT OR DELETE ON message_reactions
    FOR EACH ROW EXECUTE FUNCTION broadcast_message_reaction();

DROP TRIGGER IF EXISTS presence_broadcast_trigger ON presence_sessions;
CREATE TRIGGER presence_broadcast_trigger
    AFTER INSERT OR UPDATE OR DELETE ON presence_sessions
    FOR EACH ROW EXECUTE FUNCTION broadcast_presence_update();

DROP TRIGGER IF EXISTS call_status_broadcast_trigger ON call_sessions;
CREATE TRIGGER call_status_broadcast_trigger
    AFTER INSERT OR UPDATE ON call_sessions
    FOR EACH ROW EXECUTE FUNCTION broadcast_call_status();

DROP TRIGGER IF EXISTS activity_broadcast_trigger ON activity_feed;
CREATE TRIGGER activity_broadcast_trigger
    AFTER INSERT ON activity_feed
    FOR EACH ROW EXECUTE FUNCTION broadcast_activity();

-- Clean up typing indicators periodically (remove stale ones)
CREATE OR REPLACE FUNCTION cleanup_stale_typing_indicators()
RETURNS void AS $$
BEGIN
    DELETE FROM typing_indicators
    WHERE last_updated < NOW() - INTERVAL '30 seconds';
END;
$$ LANGUAGE plpgsql;

-- Clean up offline queue periodically
CREATE OR REPLACE FUNCTION process_offline_queue()
RETURNS void AS $$
DECLARE
    queue_item RECORD;
BEGIN
    FOR queue_item IN
        SELECT * FROM offline_queue
        WHERE processed_at IS NULL
        AND (expires_at IS NULL OR expires_at > NOW())
        AND retry_count < max_retries
        ORDER BY priority DESC, created_at ASC
        LIMIT 100
    LOOP
        -- Mark as processed (implement actual processing logic in application)
        UPDATE offline_queue
        SET processed_at = NOW()
        WHERE id = queue_item.id;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- RLS Policies for new tables

-- Typing indicators - users can only see typing in conversations they're part of
DROP POLICY IF EXISTS "users_can_read_conversation_typing" ON realtime.messages;
CREATE POLICY "users_can_read_conversation_typing" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'typing:%' AND (
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(c.participants)
        )
    )
);

-- Message reactions - conversation participants only
DROP POLICY IF EXISTS "users_can_read_message_reactions" ON realtime.messages;
CREATE POLICY "users_can_read_message_reactions" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'reactions:%' AND (
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(c.participants)
        )
    )
);

-- Presence - users can read their own and global presence
DROP POLICY IF EXISTS "users_can_read_own_presence" ON realtime.messages;
CREATE POLICY "users_can_read_own_presence" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'presence:%' AND (
        SPLIT_PART(topic, ':', 2) = auth.uid()::TEXT OR topic = 'presence:global'
    )
);

-- Call status - call participants only
DROP POLICY IF EXISTS "users_can_read_call_status" ON realtime.messages;
CREATE POLICY "users_can_read_call_status" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'calls:%' AND (
        -- Check if user is participant in the call
        EXISTS (
            SELECT 1 FROM call_sessions cs
            WHERE cs.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(cs.participants)
        )
    )
);

-- Activity feed - public activities or user's own activities
DROP POLICY IF EXISTS "users_can_read_activity_feed" ON realtime.messages;
CREATE POLICY "users_can_read_activity_feed" ON realtime.messages
FOR SELECT TO authenticated
USING (
    (topic = 'activity:discover') OR
    (topic LIKE 'activity:%' AND SPLIT_PART(topic, ':', 2) = auth.uid()::TEXT)
);

-- Comments for documentation
COMMENT ON TABLE typing_indicators IS 'Tracks users currently typing in conversations';
COMMENT ON TABLE message_reactions IS 'Emoji reactions to messages';
COMMENT ON TABLE message_reads IS 'Read receipts for messages';
COMMENT ON TABLE presence_sessions IS 'User presence tracking across devices/sessions';
COMMENT ON TABLE call_sessions IS 'Voice/video call status and metadata';
COMMENT ON TABLE user_notifications IS 'User notification preferences and delivery status';
COMMENT ON TABLE activity_feed IS 'Real-time activity feed for social features';
COMMENT ON TABLE connection_metrics IS 'Connection quality monitoring for realtime features';
COMMENT ON TABLE offline_queue IS 'Message queue for offline users';
COMMENT ON TABLE moderation_events IS 'Real-time content moderation system';