"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

export interface DiscoveryUser {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  bio?: string;
  location?: string;
  interests: string[];
  is_online: boolean;
  last_seen: string;
  distance?: number;
  compatibility_score?: number;
  age?: number;
  gender?: string;
  seeking_gender?: string;
}

export interface DiscoveryFilters {
  maxDistance: number;
  minAge: number;
  maxAge: number;
  interests?: string[];
  gender?: string;
  onlineOnly?: boolean;
}

export interface UseUserDiscoveryOptions {
  maxDistance?: number;
  minAge?: number;
  maxAge?: number;
  autoRefresh?: boolean;
  refreshInterval?: number;
  pageSize?: number;
}

export function useUserDiscovery(options: UseUserDiscoveryOptions = {}) {
  const {
    maxDistance = 50,
    minAge = 18,
    maxAge = 100,
    autoRefresh = false,
    refreshInterval = 30000,
    pageSize = 20,
  } = options;

  const [users, setUsers] = useState<DiscoveryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState<DiscoveryFilters>({
    maxDistance,
    minAge,
    maxAge,
  });

  const pageRef = useRef(0);
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const supabase = createClient();

  const fetchUsers = useCallback(
    async (page = 0, append = false) => {
      try {
        if (!append) setLoading(true);
        setError(null);

        const response = await fetch(
          `/api/explore?page=${page}&limit=${pageSize}&maxDistance=${filters.maxDistance}&minAge=${filters.minAge}&maxAge=${filters.maxAge}`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch users");
        }

        const data = await response.json();
        const fetchedUsers = data.users || [];

        if (append) {
          setUsers((prev) => [...prev, ...fetchedUsers]);
        } else {
          setUsers(fetchedUsers);
        }

        setHasMore(fetchedUsers.length === pageSize);
        pageRef.current = page;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to load users";
        setError(errorMessage);
        // In production, this would go to a logging service
        if (process.env.NODE_ENV === 'development') {
          console.error("Discovery error:", err);
        }
      } finally {
        setLoading(false);
      }
    },
    [filters, pageSize]
  );

  const refresh = useCallback(() => {
    pageRef.current = 0;
    fetchUsers(0, false);
  }, [fetchUsers]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchUsers(pageRef.current + 1, true);
    }
  }, [loading, hasMore, fetchUsers]);

  const updateFilters = useCallback((newFilters: Partial<DiscoveryFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    pageRef.current = 0;
  }, []);

  const likeUser = useCallback(
    async (userId: string) => {
      try {
        const { error: likeError } = await (supabase as any)
          .from("user_likes")
          .insert({ liked_user_id: userId });

        if (likeError) throw likeError;

        // Update local state list
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        return true;
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Like error:", err);
        }
        return false;
      }
    },
    [supabase]
  );

  const passUser = useCallback(
    async (userId: string) => {
      try {
        const { error: passError } = await (supabase as any)
          .from("user_passes")
          .insert({ passed_user_id: userId });

        if (passError) throw passError;

        // Remove from local list
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        return true;
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Pass error:", err);
        }
        return false;
      }
    },
    [supabase]
  );

  const reportUser = useCallback(
    async (userId: string, reason: string) => {
      try {
        const { error: reportError } = await (supabase as any)
          .from("user_reports")
          .insert({ reported_user_id: userId, reason });

        if (reportError) throw reportError;

        // Remove from local list
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        return true;
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Report error:", err);
        }
        return false;
      }
    },
    [supabase]
  );

  // Initial fetch
  useEffect(() => {
    fetchUsers(0, false);
  }, [filters.maxDistance, filters.minAge, filters.maxAge]);

  // Auto refresh
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshTimerRef.current = setInterval(refresh, refreshInterval);
      return () => {
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, refresh]);

  return {
    users,
    loading,
    error,
    hasMore,
    filters,
    refresh,
    loadMore,
    updateFilters,
    likeUser,
    passUser,
    reportUser,
  };
}