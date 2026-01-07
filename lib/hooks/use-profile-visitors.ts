'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface ProfileVisitor {
  id: string
  profile_id: string
  visitor_id: string
  visited_at: string
  visitor?: {
    id: string
    full_name: string
    avatar_url: string
    is_online: boolean
    last_seen_at: string
  }
}

export function useProfileVisitors(userId: string) {
  const supabase = createClient()
  const [visitors, setVisitors] = useState<ProfileVisitor[]>([])
  const [visitorsCount, setVisitorsCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch profile visitors
  const fetchVisitors = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase
        .from('profile_visitors')
        .select(`
          *,
          visitor:profiles!visitor_id(id, full_name, avatar_url, is_online, last_seen_at)
        `)
        .eq('profile_id', userId)
        .order('visited_at', { ascending: false })
        .limit(50)

      if (error) throw error

      setVisitors(data || [])
      
      // Get count of unique visitors in last 7 days
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      
      const { count } = await supabase
        .from('profile_visitors')
        .select('*', { count: 'exact', head: true })
        .eq('profile_id', userId)
        .gte('visited_at', weekAgo.toISOString())

      setVisitorsCount(count || 0)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch visitors')
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    if (userId) {
      fetchVisitors()
    }
  }, [userId, fetchVisitors])

  // Record a profile visit
  const recordVisit = useCallback(async (visitedProfileId: string) => {
    if (visitedProfileId === userId) return // Don't record self-visits

    try {
      await supabase
        .from('profile_visitors')
        .upsert({
          profile_id: visitedProfileId,
          visitor_id: userId,
          visited_at: new Date().toISOString(),
        })
    } catch (err) {
      console.error('Failed to record visit:', err)
    }
  }, [userId])

  // Get visitors grouped by time
  const getVisitorsByPeriod = useCallback(() => {
    const now = new Date()
    const today: ProfileVisitor[] = []
    const thisWeek: ProfileVisitor[] = []
    const older: ProfileVisitor[] = []

    visitors.forEach(visitor => {
      const visitDate = new Date(visitor.visited_at)
      const diffDays = Math.floor((now.getTime() - visitDate.getTime()) / (1000 * 60 * 60 * 24))

      if (diffDays === 0) {
        today.push(visitor)
      } else if (diffDays < 7) {
        thisWeek.push(visitor)
      } else {
        older.push(visitor)
      }
    })

    return { today, thisWeek, older }
  }, [visitors])

  // Format visit time
  const formatVisitTime = useCallback((visitedAt: string): string => {
    const visitDate = new Date(visitedAt)
    const now = new Date()
    const diffMs = now.getTime() - visitDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    
    return visitDate.toLocaleDateString()
  }, [])

  return {
    visitors,
    visitorsCount,
    isLoading,
    error,
    recordVisit,
    getVisitorsByPeriod,
    formatVisitTime,
    refresh: fetchVisitors,
  }
}

// Hook to track views for premium features
export function useProfileViewTracking(userId: string) {
  const { recordVisit } = useProfileVisitors(userId)
  
  // Call this when a user views another profile
  const trackProfileView = useCallback((targetProfileId: string) => {
    recordVisit(targetProfileId)
  }, [recordVisit])

  return { trackProfileView }
}
