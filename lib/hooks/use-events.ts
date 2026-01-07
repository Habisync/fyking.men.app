'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface Event {
  id: string
  creator_id: string
  title: string
  description?: string
  event_type: 'meetup' | 'party' | 'speed_dating' | 'activity' | 'virtual'
  location_name?: string
  latitude?: number
  longitude?: number
  virtual_link?: string
  max_attendees?: number
  start_time: string
  end_time?: string
  cover_image?: string
  is_public: boolean
  status: 'draft' | 'published' | 'cancelled' | 'completed'
  created_at: string
  updated_at: string
  creator?: {
    id: string
    full_name: string
    avatar_url: string
  }
  attendees_count?: number
  user_status?: 'interested' | 'going' | 'maybe' | 'not_going' | null
}

export interface EventAttendee {
  id: string
  event_id: string
  user_id: string
  status: 'interested' | 'going' | 'maybe' | 'not_going'
  created_at: string
  user?: {
    id: string
    full_name: string
    avatar_url: string
  }
}

export interface UseEventsOptions {
  userId: string
  filter?: 'all' | 'going' | 'hosting' | 'nearby'
  latitude?: number
  longitude?: number
  radiusMiles?: number
}

export function useEvents({
  userId,
  filter = 'all',
  latitude,
  longitude,
  radiusMiles = 25,
}: UseEventsOptions) {
  const supabase = createClient()
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch events
  const fetchEvents = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('events')
        .select(`
          *,
          creator:profiles!creator_id(id, full_name, avatar_url)
        `)
        .eq('status', 'published')
        .gt('start_time', new Date().toISOString())
        .order('start_time', { ascending: true })

      if (filter === 'hosting') {
        query = query.eq('creator_id', userId)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      // Fetch attendee counts and user status for each event
      const eventsWithDetails = await Promise.all(
        (data || []).map(async (event) => {
          // Get attendee count
          const { count } = await supabase
            .from('event_attendees')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', event.id)
            .in('status', ['going', 'interested'])

          // Get user's attendance status
          const { data: userAttendance } = await supabase
            .from('event_attendees')
            .select('status')
            .eq('event_id', event.id)
            .eq('user_id', userId)
            .single()

          return {
            ...event,
            attendees_count: count || 0,
            user_status: userAttendance?.status || null,
          }
        })
      )

      // Apply additional filters
      let filteredEvents = eventsWithDetails

      if (filter === 'going') {
        filteredEvents = eventsWithDetails.filter(
          e => e.user_status === 'going' || e.user_status === 'interested'
        )
      }

      if (filter === 'nearby' && latitude && longitude) {
        filteredEvents = eventsWithDetails.filter(e => {
          if (!e.latitude || !e.longitude) return false
          const distance = calculateDistance(latitude, longitude, e.latitude, e.longitude)
          return distance <= radiusMiles
        })
      }

      setEvents(filteredEvents)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch events')
    } finally {
      setIsLoading(false)
    }
  }, [userId, filter, latitude, longitude, radiusMiles])

  // Initial fetch
  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  // Create event
  const createEvent = useCallback(async (eventData: Partial<Event>) => {
    try {
      const { data, error: createError } = await supabase
        .from('events')
        .insert({
          ...eventData,
          creator_id: userId,
          status: eventData.status || 'draft',
        })
        .select()
        .single()

      if (createError) throw createError

      await fetchEvents()
      return data
    } catch (err: any) {
      setError(err.message || 'Failed to create event')
      return null
    }
  }, [userId, fetchEvents])

  // Update event
  const updateEvent = useCallback(async (eventId: string, updates: Partial<Event>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('events')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .eq('creator_id', userId)
        .select()
        .single()

      if (updateError) throw updateError

      setEvents(prev => prev.map(e => (e.id === eventId ? { ...e, ...data } : e)))
      return data
    } catch (err: any) {
      setError(err.message || 'Failed to update event')
      return null
    }
  }, [userId])

  // Delete/cancel event
  const cancelEvent = useCallback(async (eventId: string) => {
    try {
      const { error } = await supabase
        .from('events')
        .update({ status: 'cancelled' })
        .eq('id', eventId)
        .eq('creator_id', userId)

      if (error) throw error

      setEvents(prev => prev.filter(e => e.id !== eventId))
      return true
    } catch (err: any) {
      setError(err.message || 'Failed to cancel event')
      return false
    }
  }, [userId])

  // Update attendance status
  const updateAttendance = useCallback(async (
    eventId: string,
    status: 'interested' | 'going' | 'maybe' | 'not_going'
  ) => {
    try {
      const { error } = await supabase
        .from('event_attendees')
        .upsert({
          event_id: eventId,
          user_id: userId,
          status,
        })

      if (error) throw error

      setEvents(prev =>
        prev.map(e => {
          if (e.id !== eventId) return e

          const wasAttending = e.user_status === 'going' || e.user_status === 'interested'
          const isAttending = status === 'going' || status === 'interested'
          let countDiff = 0

          if (!wasAttending && isAttending) countDiff = 1
          if (wasAttending && !isAttending) countDiff = -1

          return {
            ...e,
            user_status: status,
            attendees_count: (e.attendees_count || 0) + countDiff,
          }
        })
      )

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to update attendance')
      return false
    }
  }, [userId])

  // Get event attendees
  const getAttendees = useCallback(async (eventId: string): Promise<EventAttendee[]> => {
    try {
      const { data, error } = await supabase
        .from('event_attendees')
        .select(`
          *,
          user:profiles!user_id(id, full_name, avatar_url)
        `)
        .eq('event_id', eventId)
        .in('status', ['going', 'interested'])
        .order('created_at', { ascending: false })

      if (error) throw error
      return data || []
    } catch (err: any) {
      console.error('Failed to get attendees:', err)
      return []
    }
  }, [])

  return {
    events,
    isLoading,
    error,
    createEvent,
    updateEvent,
    cancelEvent,
    updateAttendance,
    getAttendees,
    refresh: fetchEvents,
  }
}

// Helper function to calculate distance between two points
function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3959 // Earth's radius in miles
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}
