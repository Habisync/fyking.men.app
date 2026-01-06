"use client";

import { cache } from "react";
import { createClient } from "@/lib/supabase/client";

// Enterprise caching strategy for Next.js 16
export const getCachedUser = cache(async (userId: string) => {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();
  
  if (error) throw error;
  return data;
});

export const getCachedNearbyUsers = cache(async (
  latitude: number,
  longitude: number,
  radius: number = 50
) => {
  const supabase = createClient();
  const { data, error } = await (supabase as any).rpc("discover_nearby_users", {
    p_latitude: latitude,
    p_longitude: longitude,
    p_radius_miles: radius,
  });

  if (error) throw error;
  return data;
});

export const getCachedUserMetrics = cache(async (userId: string) => {
  const supabase = createClient();
  const { data, error } = await (supabase as any).rpc("get_user_metrics", {
    p_user_id: userId,
  });
  
  if (error) throw error;
  return data;
});

// Enterprise real-time subscriptions
export const subscribeToUserUpdates = (
  userId: string,
  callback: (payload: any) => void
) => {
  const supabase = createClient();
  
  return supabase
    .channel(`user-updates-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "users",
        filter: `id=eq.${userId}`,
      },
      callback
    )
    .subscribe();
};

export const subscribeToMessages = (
  userId: string,
  callback: (payload: any) => void
) => {
  const supabase = createClient();
  
  return supabase
    .channel(`messages-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `receiver_id=eq.${userId}`,
      },
      callback
    )
    .subscribe();
};

export const subscribeToMatches = (
  userId: string,
  callback: (payload: any) => void
) => {
  const supabase = createClient();
  
  return supabase
    .channel(`matches-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "matches",
        filter: `user1_id=eq.${userId}`,
      },
      callback
    )
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "matches",
        filter: `user2_id=eq.${userId}`,
      },
      callback
    )
    .subscribe();
};
