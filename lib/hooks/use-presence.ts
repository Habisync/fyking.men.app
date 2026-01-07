'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { realtimeManager } from '@/lib/supabase/realtime'

export interface PresenceUser {
  userId: string
  isOnline: boolean
  lastSeen?: string
}

export interface UsePresenceOptions {
  userId: string
  trackOnMount?: boolean
  heartbeatInterval?: number // in milliseconds
}

export function usePresence({ userId, trackOnMount = true, heartbeatInterval = 30000 }: UsePresenceOptions) {
  const supabase = createClient()
  const [isOnline, setIsOnline] = useState(false)
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null)
  const isTracking = useRef(false)

  // Update presence status in database
  const updatePresence = useCallback(async (online: boolean) => {
    try {
      await supabase.rpc('update_online_status', {
        p_user_id: userId,
        p_is_online: online,
      })
    } catch (err) {
      console.error('Failed to update presence:', err)
    }
  }, [userId])

  // Start tracking presence
  const startTracking = useCallback(async () => {
    if (isTracking.current) return

    isTracking.current = true
    setIsOnline(true)
    
    // Update database
    await updatePresence(true)
    
    // Track in realtime channel
    await realtimeManager.trackPresence(userId)

    // Start heartbeat
    heartbeatRef.current = setInterval(async () => {
      await updatePresence(true)
    }, heartbeatInterval)
  }, [userId, heartbeatInterval, updatePresence])

  // Stop tracking presence
  const stopTracking = useCallback(async () => {
    if (!isTracking.current) return

    isTracking.current = false
    setIsOnline(false)

    // Clear heartbeat
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current)
      heartbeatRef.current = null
    }

    // Update database
    await updatePresence(false)
    
    // Untrack from realtime channel
    await realtimeManager.untrackPresence(userId)
  }, [userId, updatePresence])

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startTracking()
      } else {
        // Don't fully go offline, just reduce heartbeat
        // This allows for tab switching without appearing offline
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [startTracking])

  // Handle beforeunload
  useEffect(() => {
    const handleBeforeUnload = () => {
      stopTracking()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [stopTracking])

  // Auto-start tracking on mount
  useEffect(() => {
    if (trackOnMount && userId) {
      startTracking()
    }

    return () => {
      stopTracking()
    }
  }, [trackOnMount, userId, startTracking, stopTracking])

  return {
    isOnline,
    startTracking,
    stopTracking,
  }
}

// Hook to track multiple users' presence
export function useUsersPresence(userIds: string[]) {
  const [presenceMap, setPresenceMap] = useState<Map<string, boolean>>(new Map())

  useEffect(() => {
    if (!userIds.length) return

    const unsubscribe = realtimeManager.subscribeToPresence(
      userIds,
      (userId, isOnline) => {
        setPresenceMap(prev => {
          const next = new Map(prev)
          next.set(userId, isOnline)
          return next
        })
      }
    )

    return unsubscribe
  }, [userIds])

  const isUserOnline = useCallback((userId: string) => {
    return presenceMap.get(userId) ?? false
  }, [presenceMap])

  return {
    presenceMap,
    isUserOnline,
  }
}

// Hook to get single user's online status
export function useUserOnlineStatus(targetUserId: string) {
  const supabase = createClient()
  const [isOnline, setIsOnline] = useState(false)
  const [lastSeen, setLastSeen] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchStatus() {
      setIsLoading(true)
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('is_online, last_seen_at')
          .eq('id', targetUserId)
          .single()

        if (!error && data) {
          setIsOnline(data.is_online ?? false)
          setLastSeen(data.last_seen_at)
        }
      } catch (err) {
        console.error('Failed to fetch user status:', err)
      }
      setIsLoading(false)
    }

    if (targetUserId) {
      fetchStatus()
    }
  }, [targetUserId])

  // Subscribe to realtime updates
  useEffect(() => {
    if (!targetUserId) return

    const unsubscribe = realtimeManager.subscribeToPresence(
      [targetUserId],
      (userId, online) => {
        if (userId === targetUserId) {
          setIsOnline(online)
          if (!online) {
            setLastSeen(new Date().toISOString())
          }
        }
      }
    )

    return unsubscribe
  }, [targetUserId])

  // Format last seen
  const formatLastSeen = useCallback((): string => {
    if (isOnline) return 'Online now'
    if (!lastSeen) return 'Offline'

    const lastSeenDate = new Date(lastSeen)
    const now = new Date()
    const diffMs = now.getTime() - lastSeenDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    
    return lastSeenDate.toLocaleDateString()
  }, [isOnline, lastSeen])

  return {
    isOnline,
    lastSeen,
    formatLastSeen,
    isLoading,
  }
}
