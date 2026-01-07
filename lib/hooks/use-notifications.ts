'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { realtimeManager } from '@/lib/supabase/realtime'

export interface Notification {
  id: string
  user_id: string
  type: 'match' | 'message' | 'like' | 'system'
  title: string
  content: string
  data?: Record<string, any>
  read_at: string | null
  created_at: string
}

export interface UseNotificationsOptions {
  userId: string
  limit?: number
  autoMarkAsRead?: boolean
}

export function useNotifications({
  userId,
  limit = 50,
  autoMarkAsRead = false,
}: UseNotificationsOptions) {
  const supabase = createClient()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (fetchError) throw fetchError

      setNotifications(data || [])
      setUnreadCount(data?.filter(n => !n.read_at).length || 0)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch notifications')
    } finally {
      setIsLoading(false)
    }
  }, [userId, limit])

  // Initial fetch
  useEffect(() => {
    if (userId) {
      fetchNotifications()
    }
  }, [userId, fetchNotifications])

  // Subscribe to new notifications
  useEffect(() => {
    if (!userId) return

    const unsubscribe = realtimeManager.subscribeToNotifications(
      userId,
      (notification: Notification) => {
        setNotifications(prev => [notification, ...prev])
        if (!notification.read_at) {
          setUnreadCount(prev => prev + 1)
        }

        // Show browser notification if permitted
        if (Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.content,
            icon: '/icon.svg',
            tag: notification.id,
          })
        }
      }
    )

    return unsubscribe
  }, [userId])

  // Mark single notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId)

      if (error) throw error

      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n
        )
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err: any) {
      console.error('Failed to mark as read:', err)
    }
  }, [])

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .is('read_at', null)

      if (error) throw error

      setNotifications(prev =>
        prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      )
      setUnreadCount(0)
    } catch (err: any) {
      console.error('Failed to mark all as read:', err)
    }
  }, [userId])

  // Delete notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      const notification = notifications.find(n => n.id === notificationId)
      
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)

      if (error) throw error

      setNotifications(prev => prev.filter(n => n.id !== notificationId))
      if (notification && !notification.read_at) {
        setUnreadCount(prev => Math.max(0, prev - 1))
      }
    } catch (err: any) {
      console.error('Failed to delete notification:', err)
    }
  }, [notifications])

  // Clear all notifications
  const clearAll = useCallback(async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)

      if (error) throw error

      setNotifications([])
      setUnreadCount(0)
    } catch (err: any) {
      console.error('Failed to clear notifications:', err)
    }
  }, [userId])

  // Request browser notification permission
  const requestPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }
    return false
  }, [])

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    requestPermission,
    refresh: fetchNotifications,
  }
}

// Simplified hook for just unread count
export function useUnreadNotificationCount(userId: string) {
  const supabase = createClient()
  const [count, setCount] = useState(0)

  useEffect(() => {
    async function fetchCount() {
      const { count: unreadCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .is('read_at', null)

      setCount(unreadCount || 0)
    }

    if (userId) {
      fetchCount()

      // Subscribe to changes
      const unsubscribe = realtimeManager.subscribeToNotifications(
        userId,
        () => setCount(prev => prev + 1)
      )

      return unsubscribe
    }
  }, [userId])

  return count
}
