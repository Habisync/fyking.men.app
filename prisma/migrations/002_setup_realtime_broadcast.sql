-- Supabase Realtime Broadcast Setup Migration
-- Following the patterns from use-realtime.md guide

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create a generic function for broadcasting table changes
-- This replaces postgres_changes with broadcast for better performance and scalability
CREATE OR REPLACE FUNCTION broadcast_table_changes()
RETURNS TRIGGER AS $$
DECLARE
    channel_name TEXT;
    event_type TEXT;
BEGIN
    -- Generate channel name based on table and primary key
    -- Pattern: table_name:record_id
    channel_name := TG_TABLE_NAME || ':' || COALESCE(NEW.id::TEXT, OLD.id::TEXT);

    -- Map PostgreSQL operation to event type
    CASE TG_OP
        WHEN 'INSERT' THEN event_type := 'INSERT';
        WHEN 'UPDATE' THEN event_type := 'UPDATE';
        WHEN 'DELETE' THEN event_type := 'DELETE';
        ELSE event_type := TG_OP;
    END CASE;

    -- Broadcast the change using realtime.broadcast_changes
    -- This is the recommended approach from Supabase realtime guide
    PERFORM realtime.broadcast_changes(
        channel_name,
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Specific function for messages table with conversation context
CREATE OR REPLACE FUNCTION broadcast_message_changes()
RETURNS TRIGGER AS $$
DECLARE
    conversation_id TEXT;
    channel_name TEXT;
    event_type TEXT;
BEGIN
    -- Get conversation ID for channel naming
    conversation_id := COALESCE(NEW.conversation_id::TEXT, OLD.conversation_id::TEXT);

    -- Channel pattern: messages:conversation_id
    -- This allows efficient filtering and targeted broadcasts
    channel_name := 'messages:' || conversation_id;

    -- Map operation to event type
    CASE TG_OP
        WHEN 'INSERT' THEN event_type := 'message_created';
        WHEN 'UPDATE' THEN event_type := 'message_updated';
        WHEN 'DELETE' THEN event_type := 'message_deleted';
        ELSE event_type := TG_OP;
    END CASE;

    -- Broadcast with specific event naming (snake_case as per guide)
    PERFORM realtime.broadcast_changes(
        channel_name,
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    -- Also broadcast to general messages channel for cross-conversation updates
    PERFORM realtime.broadcast_changes(
        'messages:all',
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for conversation changes (participants, metadata)
CREATE OR REPLACE FUNCTION broadcast_conversation_changes()
RETURNS TRIGGER AS $$
DECLARE
    channel_name TEXT;
    event_type TEXT;
BEGIN
    -- Channel pattern: conversations:user_id for personalized updates
    -- This broadcasts to all participants of the conversation
    channel_name := 'conversations:' || COALESCE(NEW.id::TEXT, OLD.id::TEXT);

    CASE TG_OP
        WHEN 'INSERT' THEN event_type := 'conversation_created';
        WHEN 'UPDATE' THEN event_type := 'conversation_updated';
        WHEN 'DELETE' THEN event_type := 'conversation_deleted';
        ELSE event_type := TG_OP;
    END CASE;

    PERFORM realtime.broadcast_changes(
        channel_name,
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for user online status changes
CREATE OR REPLACE FUNCTION broadcast_user_status_changes()
RETURNS TRIGGER AS $$
DECLARE
    channel_name TEXT;
BEGIN
    -- Only broadcast significant status changes
    IF TG_OP = 'UPDATE' AND (
        OLD.is_online != NEW.is_online OR
        OLD.last_seen < NEW.last_seen - INTERVAL '5 minutes'
    ) THEN
        -- Broadcast to user's personal channel
        channel_name := 'user:' || NEW.id::TEXT || ':status';

        PERFORM realtime.broadcast_changes(
            channel_name,
            'status_changed',
            'status_changed',
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            NEW,
            OLD
        );

        -- Also broadcast to general presence channel
        PERFORM realtime.broadcast_changes(
            'presence:all',
            'user_status_changed',
            'user_status_changed',
            TG_TABLE_NAME,
            TG_TABLE_SCHEMA,
            jsonb_build_object(
                'user_id', NEW.id,
                'is_online', NEW.is_online,
                'last_seen', NEW.last_seen
            ),
            NULL
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for event changes
CREATE OR REPLACE FUNCTION broadcast_event_changes()
RETURNS TRIGGER AS $$
DECLARE
    channel_name TEXT;
    event_type TEXT;
BEGIN
    channel_name := 'events:' || COALESCE(NEW.id::TEXT, OLD.id::TEXT);

    CASE TG_OP
        WHEN 'INSERT' THEN event_type := 'event_created';
        WHEN 'UPDATE' THEN event_type := 'event_updated';
        WHEN 'DELETE' THEN event_type := 'event_deleted';
        ELSE event_type := TG_OP;
    END CASE;

    PERFORM realtime.broadcast_changes(
        channel_name,
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    -- Also broadcast to general events channel for discovery
    PERFORM realtime.broadcast_changes(
        'events:discover',
        event_type,
        event_type,
        TG_TABLE_NAME,
        TG_TABLE_SCHEMA,
        NEW,
        OLD
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for all tables that need realtime updates
-- Messages table - most critical for chat functionality
DROP TRIGGER IF EXISTS messages_broadcast_trigger ON messages;
CREATE TRIGGER messages_broadcast_trigger
    AFTER INSERT OR UPDATE OR DELETE ON messages
    FOR EACH ROW EXECUTE FUNCTION broadcast_message_changes();

-- Conversations table
DROP TRIGGER IF EXISTS conversations_broadcast_trigger ON conversations;
CREATE TRIGGER conversations_broadcast_trigger
    AFTER INSERT OR UPDATE OR DELETE ON conversations
    FOR EACH ROW EXECUTE FUNCTION broadcast_conversation_changes();

-- Users table for presence/online status
DROP TRIGGER IF EXISTS users_status_broadcast_trigger ON users;
CREATE TRIGGER users_status_broadcast_trigger
    AFTER UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION broadcast_user_status_changes();

-- Events table
DROP TRIGGER IF EXISTS events_broadcast_trigger ON events;
CREATE TRIGGER events_broadcast_trigger
    AFTER INSERT OR UPDATE OR DELETE ON events
    FOR EACH ROW EXECUTE FUNCTION broadcast_event_changes();

-- Matches table for match notifications
DROP TRIGGER IF EXISTS matches_broadcast_trigger ON matches;
CREATE TRIGGER matches_broadcast_trigger
    AFTER INSERT ON matches
    FOR EACH ROW EXECUTE FUNCTION broadcast_table_changes();

-- Event attendees table
DROP TRIGGER IF EXISTS event_attendees_broadcast_trigger ON event_attendees;
CREATE TRIGGER event_attendees_broadcast_trigger
    AFTER INSERT OR UPDATE OR DELETE ON event_attendees
    FOR EACH ROW EXECUTE FUNCTION broadcast_table_changes();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participants ON conversations USING GIN(participants);
CREATE INDEX IF NOT EXISTS idx_users_online_status ON users(is_online, last_seen);
CREATE INDEX IF NOT EXISTS idx_events_public_active ON events(is_public, start_time) WHERE is_public = true;

-- RLS Policies for realtime.messages table
-- These are required for private channels to work properly

-- Allow authenticated users to read messages from conversations they're part of
DROP POLICY IF EXISTS "users_can_read_conversation_messages" ON realtime.messages;
CREATE POLICY "users_can_read_conversation_messages" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'messages:%' AND (
        -- Check if user is participant in the conversation
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(c.participants)
        )
        -- Or if it's the general messages channel
        OR topic = 'messages:all'
    )
);

-- Allow authenticated users to send messages to conversations they're part of
DROP POLICY IF EXISTS "users_can_send_conversation_messages" ON realtime.messages;
CREATE POLICY "users_can_send_conversation_messages" ON realtime.messages
FOR INSERT TO authenticated
WITH CHECK (
    topic LIKE 'messages:%' AND (
        -- Check if user is participant in the conversation
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(c.participants)
        )
        -- Or if it's the general messages channel
        OR topic = 'messages:all'
    )
);

-- Allow users to read their own status updates
DROP POLICY IF EXISTS "users_can_read_own_status" ON realtime.messages;
CREATE POLICY "users_can_read_own_status" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'user:%:status' AND
    SPLIT_PART(topic, ':', 2) = auth.uid()::TEXT
);

-- Allow users to read presence updates
DROP POLICY IF EXISTS "users_can_read_presence" ON realtime.messages;
CREATE POLICY "users_can_read_presence" ON realtime.messages
FOR SELECT TO authenticated
USING (topic = 'presence:all');

-- Allow users to read their conversation updates
DROP POLICY IF EXISTS "users_can_read_conversation_updates" ON realtime.messages;
CREATE POLICY "users_can_read_conversation_updates" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'conversations:%' AND (
        -- Check if user is participant in the conversation
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id::TEXT = SPLIT_PART(topic, ':', 2)
            AND auth.uid()::TEXT = ANY(c.participants)
        )
    )
);

-- Allow users to read events they're interested in
DROP POLICY IF EXISTS "users_can_read_event_updates" ON realtime.messages;
CREATE POLICY "users_can_read_event_updates" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'events:%' OR topic = 'events:discover'
);

-- Allow users to read their match notifications
DROP POLICY IF EXISTS "users_can_read_match_updates" ON realtime.messages;
CREATE POLICY "users_can_read_match_updates" ON realtime.messages
FOR SELECT TO authenticated
USING (
    topic LIKE 'matches:%' AND (
        SPLIT_PART(topic, ':', 2) = auth.uid()::TEXT OR
        SPLIT_PART(topic, ':', 3) = auth.uid()::TEXT
    )
);

-- Performance indexes for RLS policies
CREATE INDEX IF NOT EXISTS idx_realtime_messages_topic ON realtime.messages(topic);
CREATE INDEX IF NOT EXISTS idx_realtime_messages_created_at ON realtime.messages(created_at DESC);

-- Comments for documentation
COMMENT ON FUNCTION broadcast_message_changes() IS 'Broadcasts message changes using realtime.broadcast_changes for better performance than postgres_changes';
COMMENT ON FUNCTION broadcast_conversation_changes() IS 'Broadcasts conversation changes to all participants';
COMMENT ON FUNCTION broadcast_user_status_changes() IS 'Broadcasts user online/offline status changes';
COMMENT ON FUNCTION broadcast_event_changes() IS 'Broadcasts event changes for real-time event discovery';
COMMENT ON TRIGGER messages_broadcast_trigger ON messages IS 'Triggers realtime broadcasts for message changes';
COMMENT ON TRIGGER conversations_broadcast_trigger ON conversations IS 'Triggers realtime broadcasts for conversation changes';
COMMENT ON TRIGGER users_status_broadcast_trigger ON users IS 'Triggers realtime broadcasts for user status changes';
COMMENT ON TRIGGER events_broadcast_trigger ON events IS 'Triggers realtime broadcasts for event changes';