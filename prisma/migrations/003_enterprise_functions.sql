-- Enterprise Analytics Tracking Function
CREATE OR REPLACE FUNCTION track_user_analytics(
  p_user_id TEXT,
  p_event_type TEXT,
  p_event_data JSONB DEFAULT '{}',
  p_session_id TEXT DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_referrer TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO user_analytics (
    user_id,
    event_type,
    event_data,
    session_id,
    ip_address,
    user_agent,
    referrer,
    created_at
  ) VALUES (
    p_user_id,
    p_event_type,
    p_event_data,
    p_session_id,
    p_ip_address,
    p_user_agent,
    p_referrer,
    NOW()
  );
END;
$$;

-- Enterprise User Metrics Function
CREATE OR REPLACE FUNCTION get_user_metrics(p_user_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_messages', (SELECT COUNT(*) FROM messages WHERE sender_id = p_user_id OR receiver_id = p_user_id),
    'total_matches', (SELECT COUNT(*) FROM matches WHERE user1_id = p_user_id OR user2_id = p_user_id),
    'total_events', (SELECT COUNT(*) FROM events WHERE organizer_id = p_user_id),
    'profile_views', (SELECT COUNT(*) FROM profile_views WHERE viewed_id = p_user_id),
    'last_active', (SELECT last_active_at FROM users WHERE id = p_user_id)
  ) INTO result;
  
  RETURN result;
END;
$$;

-- Enterprise Location-based Discovery Function
CREATE OR REPLACE FUNCTION discover_nearby_users(
  p_user_id TEXT,
  p_latitude FLOAT,
  p_longitude FLOAT,
  p_radius_miles INTEGER DEFAULT 50,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  user_id TEXT,
  username TEXT,
  name TEXT,
  avatar TEXT,
  distance_miles FLOAT,
  match_score FLOAT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.username,
    u.name,
    u.avatar,
    ROUND(
      3959 * acos(
        LEAST(1.0, 
          GREATEST(-1.0,
            COS(RADIANS(p_latitude)) * COS(RADIANS(u.latitude)) * 
            COS(RADIANS(u.longitude) - RADIANS(p_longitude)) + 
            SIN(RADIANS(p_latitude)) * SIN(RADIANS(u.latitude))
          )
        )
      ), 2
    ) AS distance_miles,
    0.8 AS match_score -- Placeholder for AI-powered matching
  FROM users u
  WHERE u.id != p_user_id
    AND u.latitude IS NOT NULL
    AND u.longitude IS NOT NULL
    AND u.is_banned = false
    AND u.id NOT IN (
      SELECT blocked_id FROM blocks WHERE blocker_id = p_user_id
      UNION
      SELECT blocker_id FROM blocks WHERE blocked_id = p_user_id
    )
  HAVING distance_miles <= p_radius_miles
  ORDER BY distance_miles ASC
  LIMIT p_limit;
END;
$$;
