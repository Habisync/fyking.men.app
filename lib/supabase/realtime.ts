'use client'

import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export type RealtimeMessage = {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  message_type: 'text' | 'image' | 'system'
  media_url?: string
  media_type?: string
  created_at: string
  read_at?: string
}

export type TypingIndicator = {
  conversation_id: string
  user_id: string
  is_typing: boolean
  updated_at: string
}

export type PresenceState = {
  user_id: string
  is_online: boolean
  last_seen: string
}

// Realtime subscription manager
class RealtimeManager {
  private supabase = createClient()
  private channels: Map<string, RealtimeChannel> = new Map()
  private presenceChannel: RealtimeChannel | null = null

  // Subscribe to messages in a conversation
  subscribeToMessages(
    conversationId: string,
    onMessage: (message: RealtimeMessage) => void,
    onDelete?: (messageId: string) => void
  ): () => void {
    const channelName = `messages:${conversationId}`
    
    if (this.channels.has(channelName)) {
      return () => this.unsubscribe(channelName)
    }

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload: RealtimePostgresChangesPayload<RealtimeMessage>) => {
          if (payload.new) {
            onMessage(payload.new as RealtimeMessage)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload: RealtimePostgresChangesPayload<RealtimeMessage>) => {
          const message = payload.new as RealtimeMessage & { is_deleted?: boolean }
          if (message.is_deleted && onDelete) {
            onDelete(message.id)
          } else {
            onMessage(message)
          }
        }
      )
      .subscribe()

    this.channels.set(channelName, channel)
    return () => this.unsubscribe(channelName)
  }

  // Subscribe to typing indicators
  subscribeToTyping(
    conversationId: string,
    onTyping: (indicator: TypingIndicator) => void
  ): () => void {
    const channelName = `typing:${conversationId}`
    
    if (this.channels.has(channelName)) {
      return () => this.unsubscribe(channelName)
    }

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'typing_indicators',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload: RealtimePostgresChangesPayload<TypingIndicator>) => {
          if (payload.new) {
            onTyping(payload.new as TypingIndicator)
          }
        }
      )
      .subscribe()

    this.channels.set(channelName, channel)
    return () => this.unsubscribe(channelName)
  }

  // Broadcast typing status
  async setTypingStatus(conversationId: string, userId: string, isTyping: boolean): Promise<void> {
    await this.supabase.from('typing_indicators').upsert({
      conversation_id: conversationId,
      user_id: userId,
      is_typing: isTyping,
      updated_at: new Date().toISOString(),
    })
  }

  // Subscribe to user presence (online/offline)
  subscribeToPresence(
    userIds: string[],
    onPresenceChange: (userId: string, isOnline: boolean) => void
  ): () => void {
    if (this.presenceChannel) {
      this.presenceChannel.unsubscribe()
    }

    this.presenceChannel = this.supabase
      .channel('online-users')
      .on('presence', { event: 'sync' }, () => {
        const state = this.presenceChannel?.presenceState()
        if (state) {
          userIds.forEach(userId => {
            const isOnline = Object.values(state).some(
              (presence: any) => presence[0]?.user_id === userId
            )
            onPresenceChange(userId, isOnline)
          })
        }
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        newPresences.forEach((presence: any) => {
          if (userIds.includes(presence.user_id)) {
            onPresenceChange(presence.user_id, true)
          }
        })
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        leftPresences.forEach((presence: any) => {
          if (userIds.includes(presence.user_id)) {
            onPresenceChange(presence.user_id, false)
          }
        })
      })
      .subscribe()

    return () => {
      this.presenceChannel?.unsubscribe()
      this.presenceChannel = null
    }
  }

  // Track user presence
  async trackPresence(userId: string): Promise<void> {
    if (!this.presenceChannel) {
      this.presenceChannel = this.supabase.channel('online-users')
      await this.presenceChannel.subscribe()
    }

    await this.presenceChannel.track({
      user_id: userId,
      online_at: new Date().toISOString(),
    })

    // Update database
    await this.supabase.rpc('update_online_status', {
      p_user_id: userId,
      p_is_online: true,
    })
  }

  // Untrack presence (going offline)
  async untrackPresence(userId: string): Promise<void> {
    if (this.presenceChannel) {
      await this.presenceChannel.untrack()
    }

    await this.supabase.rpc('update_online_status', {
      p_user_id: userId,
      p_is_online: false,
    })
  }

  // Subscribe to notifications
  subscribeToNotifications(
    userId: string,
    onNotification: (notification: any) => void
  ): () => void {
    const channelName = `notifications:${userId}`
    
    if (this.channels.has(channelName)) {
      return () => this.unsubscribe(channelName)
    }

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.new) {
            onNotification(payload.new)
          }
        }
      )
      .subscribe()

    this.channels.set(channelName, channel)
    return () => this.unsubscribe(channelName)
  }

  // Subscribe to new matches
  subscribeToMatches(
    userId: string,
    onMatch: (match: any) => void
  ): () => void {
    const channelName = `matches:${userId}`
    
    if (this.channels.has(channelName)) {
      return () => this.unsubscribe(channelName)
    }

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_matches',
          filter: `to_user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.new) {
            onMatch(payload.new)
          }
        }
      )
      .subscribe()

    this.channels.set(channelName, channel)
    return () => this.unsubscribe(channelName)
  }

  // Unsubscribe from a channel
  private unsubscribe(channelName: string): void {
    const channel = this.channels.get(channelName)
    if (channel) {
      channel.unsubscribe()
      this.channels.delete(channelName)
    }
  }

  // Cleanup all subscriptions
  cleanup(): void {
    this.channels.forEach((channel) => channel.unsubscribe())
    this.channels.clear()
    if (this.presenceChannel) {
      this.presenceChannel.unsubscribe()
      this.presenceChannel = null
    }
  }
}

// Singleton instance
export const realtimeManager = new RealtimeManager()

// React hooks for realtime features
export function useRealtimeMessages(
  conversationId: string | null,
  onMessage: (message: RealtimeMessage) => void
) {
  if (typeof window === 'undefined' || !conversationId) return

  return realtimeManager.subscribeToMessages(conversationId, onMessage)
}

export function useRealtimeTyping(
  conversationId: string | null,
  onTyping: (indicator: TypingIndicator) => void
) {
  if (typeof window === 'undefined' || !conversationId) return

  return realtimeManager.subscribeToTyping(conversationId, onTyping)
}

export function useRealtimeNotifications(
  userId: string | null,
  onNotification: (notification: any) => void
) {
  if (typeof window === 'undefined' || !userId) return

  return realtimeManager.subscribeToNotifications(userId, onNotification)
}
