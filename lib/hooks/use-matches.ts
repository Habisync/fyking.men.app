'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { HorusAnalytics } from '@/lib/horus-analytics'

interface Match {
  profile_id: string
  full_name: string
  avatar_url?: string
  age: number
  distance: number
  compatibility_score: number
}

interface UseMatchesReturn {
  matches: Match[]
  loading: boolean
  error: string | null
  hasMore: boolean
  loadMore: () => Promise<void>
  refresh: () => Promise<void>
  like: (userId: string) => Promise<void>
  pass: (userId: string) => Promise<void>
  superLike: (userId: string) => Promise<void>
}

export function useMatches(limit: number = 10): UseMatchesReturn {
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const supabase = createClient()

  const fetchMatches = useCallback(async (reset: boolean = false) => {
    try {
      if (reset) {
        setLoading(true)
        setOffset(0)
        setMatches([])
      } else {
        setIsLoadingMore(true)
      }

      setError(null)

      const response = await fetch(`/api/matches?limit=${limit}&offset=${reset ? 0 : offset}`)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch matches')
      }

      const newMatches = result.matches || []

      if (reset) {
        setMatches(newMatches)
      } else {
        setMatches(prev => [...prev, ...newMatches])
      }

      setHasMore(newMatches.length === limit)
      setOffset(prev => prev + newMatches.length)

      // Track discovery event
      HorusAnalytics.trackEvent({
        type: 'matches_loaded',
        data: { count: newMatches.length, hasMore: newMatches.length === limit }
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load matches'
      setError(message)
      console.error('useMatches error:', err)
    } finally {
      setLoading(false)
      setIsLoadingMore(false)
    }
  }, [limit, offset])

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore) return
    await fetchMatches(false)
  }, [hasMore, isLoadingMore, fetchMatches])

  const refresh = useCallback(async () => {
    await fetchMatches(true)
  }, [fetchMatches])

  const handleMatchAction = useCallback(async (targetUserId: string, action: 'like' | 'pass' | 'super_like') => {
    try {
      const response = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUserId, action })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to process match action')
      }

      // Remove the matched user from current matches
      setMatches(prev => prev.filter(match => match.profile_id !== targetUserId))

      // Track the action
      HorusAnalytics.trackEvent({
        type: `match_${action}`,
        data: {
          targetUserId,
          isMutual: result.is_mutual,
          matchType: result.match_type
        }
      })

      // If it's a mutual match, show celebration
      if (result.is_mutual) {
        HorusAnalytics.trackConversion(targetUserId, 'mutual_match', 1)
      }

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process action'
      setError(message)
      throw new Error(message)
    }
  }, [])

  const like = useCallback((userId: string) => handleMatchAction(userId, 'like'), [handleMatchAction])
  const pass = useCallback((userId: string) => handleMatchAction(userId, 'pass'), [handleMatchAction])
  const superLike = useCallback((userId: string) => handleMatchAction(userId, 'super_like'), [handleMatchAction])

  useEffect(() => {
    fetchMatches(true)
  }, [])

  return {
    matches,
    loading,
    error,
    hasMore,
    loadMore,
    refresh,
    like,
    pass,
    superLike,
  }
}