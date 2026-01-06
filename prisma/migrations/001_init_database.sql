-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create indexes for spatial queries
CREATE INDEX IF NOT EXISTS idx_users_location ON users USING GIST (
    ST_Point(longitude, latitude)
);

CREATE INDEX IF NOT INDEX idx_events_location ON events USING GIST (
    ST_Point(longitude, latitude)
);

-- Function to get nearby users with distance calculation
CREATE OR REPLACE FUNCTION get_nearby_users(
    lat FLOAT,
    lng FLOAT,
    radius FLOAT DEFAULT 5,
    limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
    id TEXT,
    name TEXT,
    username TEXT,
    avatar TEXT,
    bio TEXT,
    latitude FLOAT,
    longitude FLOAT,
    location TEXT,
    interests TEXT[],
    is_online BOOLEAN,
    last_seen TIMESTAMP,
    distance FLOAT,
    compatibility_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id,
        u.name,
        u.username,
        u.avatar,
        u.bio,
        u.latitude,
        u.longitude,
        u.location,
        u.interests,
        u.is_online,
        u.last_seen,
        ROUND(
            ST_Distance(
                ST_Point(lng, lat)::geography,
                ST_Point(u.longitude, u.latitude)::geography
            ) / 1609.34, -- Convert meters to miles
            2
        ) as distance,
        -- Simple compatibility score based on shared interests
        CASE 
            WHEN u.interests IS NOT NULL THEN
                (SELECT COUNT(*) FROM unnest(u.interests) as interest 
                 WHERE interest = ANY(
                     SELECT interests FROM users WHERE id = (
                         SELECT MIN(id) FROM users WHERE latitude = lat AND longitude = lng
                     )
                 )
                 )::FLOAT / GREATEST(array_length(u.interests, 1), 1)
            ELSE 0.5
        END as compatibility_score
    FROM users u
    WHERE u.id != (
        SELECT id FROM users WHERE latitude = lat AND longitude = lng LIMIT 1
    )
    AND ST_DWithin(
        ST_Point(lng, lat)::geography,
        ST_Point(u.longitude, u.latitude)::geography,
        radius * 1609.34 -- Convert miles to meters
    )
    ORDER BY distance
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get nearby users with preferences filtering
CREATE OR REPLACE FUNCTION get_nearby_users_with_preferences(
    current_user_id TEXT,
    lat FLOAT,
    lng FLOAT,
    radius FLOAT DEFAULT 5,
    limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
    id TEXT,
    name TEXT,
    username TEXT,
    avatar TEXT,
    bio TEXT,
    latitude FLOAT,
    longitude FLOAT,
    location TEXT,
    interests TEXT[],
    is_online BOOLEAN,
    last_seen TIMESTAMP,
    age INTEGER,
    distance FLOAT,
    compatibility_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    WITH current_user_prefs AS (
        SELECT 
            age_range,
            max_distance,
            gender,
            seeking_gender,
            interests as user_interests,
            latitude as user_lat,
            longitude as user_lng
        FROM users
        WHERE id = current_user_id
    ),
    blocked_users AS (
        SELECT blocked_id FROM blocks WHERE blocker_id = current_user_id
    )
    SELECT 
        u.id,
        u.name,
        u.username,
        u.avatar,
        u.bio,
        u.latitude,
        u.longitude,
        u.location,
        u.interests,
        u.is_online,
        u.last_seen,
        EXTRACT(YEAR FROM AGE(u.created_at)) as age,
        ROUND(
            ST_Distance(
                ST_Point(lng, lat)::geography,
                ST_Point(u.longitude, u.latitude)::geography
            ) / 1609.34,
            2
        ) as distance,
        CASE 
            WHEN u.interests IS NOT NULL AND cup.user_interests IS NOT NULL THEN
                (SELECT COUNT(*) FROM unnest(u.interests) as interest 
                 WHERE interest = ANY(cup.user_interests)
                 )::FLOAT / GREATEST(
                    array_length(u.interests, 1), 
                    array_length(cup.user_interests, 1),
                    1
                 )
            ELSE 0.5
        END as compatibility_score
    FROM users u
    CROSS JOIN current_user_prefs cup
    LEFT JOIN blocked_users bu ON u.id = bu.blocked_id
    WHERE u.id != current_user_id
    AND bu.blocked_id IS NULL -- Not blocked
    AND ST_DWithin(
        ST_Point(lng, lat)::geography,
        ST_Point(u.longitude, u.latitude)::geography,
        (COALESCE(cup.max_distance, radius)) * 1609.34
    )
    -- Apply preference filters
    AND (
        cup.seeking_gender IS NULL 
        OR u.gender = cup.seeking_gender
    )
    AND (
        cup.age_range IS NULL 
        OR EXTRACT(YEAR FROM AGE(u.created_at)) BETWEEN cup.age_range - 5 AND cup.age_range + 5
    )
    ORDER BY distance, compatibility_score DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get nearby events
CREATE OR REPLACE FUNCTION get_nearby_events(
    lat FLOAT,
    lng FLOAT,
    radius FLOAT DEFAULT 10,
    limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
    id TEXT,
    title TEXT,
    description TEXT,
    category TEXT,
    location TEXT,
    latitude FLOAT,
    longitude FLOAT,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    max_attendees INTEGER,
    price FLOAT,
    currency TEXT,
    organizer_id TEXT,
    image_url TEXT,
    tags TEXT[],
    is_public BOOLEAN,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    distance FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        e.*,
        ROUND(
            ST_Distance(
                ST_Point(lng, lat)::geography,
                ST_Point(e.longitude, e.latitude)::geography
            ) / 1609.34,
            2
        ) as distance
    FROM events e
    WHERE e.is_public = true
    AND e.start_time > NOW()
    AND ST_DWithin(
        ST_Point(lng, lat)::geography,
        ST_Point(e.longitude, e.latitude)::geography,
        radius * 1609.34
    )
    ORDER BY e.start_time, distance
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to find matches for a user
CREATE OR REPLACE FUNCTION find_matches(
    user_id TEXT,
    limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
    id TEXT,
    user1_id TEXT,
    user2_id TEXT,
    match_type TEXT,
    strength FLOAT,
    created_at TIMESTAMP,
    matched_user_id TEXT,
    matched_user_name TEXT,
    matched_user_username TEXT,
    matched_user_avatar TEXT,
    matched_user_bio TEXT,
    matched_user_interests TEXT[],
    compatibility_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    WITH user_profile AS (
        SELECT interests, latitude, longitude, age_range, gender, seeking_gender
        FROM users WHERE id = user_id
    ),
    potential_matches AS (
        SELECT 
            u.*,
            CASE 
                WHEN u.interests IS NOT NULL AND up.interests IS NOT NULL THEN
                    (SELECT COUNT(*) FROM unnest(u.interests) as interest 
                     WHERE interest = ANY(up.interests)
                     )::FLOAT / GREATEST(
                        array_length(u.interests, 1), 
                        array_length(up.interests, 1),
                        1
                     )
                ELSE 0.5
            END as interest_compatibility,
            ROUND(
                ST_Distance(
                    ST_Point(up.longitude, up.latitude)::geography,
                    ST_Point(u.longitude, u.latitude)::geography
                ) / 1609.34,
                2
            ) as distance_miles
        FROM users u, user_profile up
        WHERE u.id != user_id
        AND u.id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = user_id)
        AND u.id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = user_id)
        AND (
            up.seeking_gender IS NULL 
            OR u.gender = up.seeking_gender
        )
        AND ST_DWithin(
            ST_Point(up.longitude, up.latitude)::geography,
            ST_Point(u.longitude, u.latitude)::geography,
            50 * 1609.34 -- 50 mile radius
        )
    )
    SELECT 
        COALESCE(m.id, gen_random_uuid()::text) as id,
        COALESCE(m.user1_id, user_id) as user1_id,
        COALESCE(m.user2_id, pm.id) as user2_id,
        COALESCE(m.match_type, 'INTEREST_BASED') as match_type,
        COALESCE(m.strength, pm.interest_compatibility) as strength,
        COALESCE(m.created_at, NOW()) as created_at,
        pm.id as matched_user_id,
        pm.name as matched_user_name,
        pm.username as matched_user_username,
        pm.avatar as matched_user_avatar,
        pm.bio as matched_user_bio,
        pm.interests as matched_user_interests,
        pm.interest_compatibility as compatibility_score
    FROM potential_matches pm
    LEFT JOIN matches m ON (
        (m.user1_id = user_id AND m.user2_id = pm.id) OR
        (m.user2_id = user_id AND m.user1_id = pm.id)
    )
    ORDER BY pm.interest_compatibility DESC, pm.distance_miles
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to update online status
CREATE OR REPLACE FUNCTION update_online_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Update last_seen and set online status
    NEW.last_seen = NOW();
    NEW.is_online = true;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update online status when user is active
CREATE TRIGGER update_user_online_status
    AFTER UPDATE ON users
    FOR EACH ROW
    WHEN (OLD.last_seen < NOW() - INTERVAL '5 minutes')
    EXECUTE FUNCTION update_online_status();

-- Function to clean up old messages (optional, for data retention)
CREATE OR REPLACE FUNCTION cleanup_old_messages()
RETURNS void AS $$
BEGIN
    DELETE FROM messages 
    WHERE created_at < NOW() - INTERVAL '1 year';
END;
$$ LANGUAGE plpgsql;

-- Analytics events table for tracking
CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    event_name TEXT NOT NULL,
    properties JSONB,
    user_id TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    INDEX idx_analytics_events_user_id (user_id),
    INDEX idx_analytics_events_event_name (event_name),
    INDEX idx_analytics_events_created_at (created_at)
);

-- Increment function for message counts
CREATE OR REPLACE FUNCTION increment(table_name TEXT, id_value TEXT, column_name TEXT)
RETURNS INTEGER AS $$
DECLARE
    current_value INTEGER;
BEGIN
    EXECUTE format('SELECT %I FROM %I WHERE id = %L', column_name, table_name, id_value)
    INTO current_value;
    
    IF current_value IS NULL THEN
        current_value := 0;
    END IF;
    
    current_value := current_value + 1;
    
    EXECUTE format('UPDATE %I SET %I = %L WHERE id = %L', table_name, column_name, current_value, id_value);
    
    RETURN current_value;
END;
$$ LANGUAGE plpgsql;
