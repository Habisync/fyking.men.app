/**
 * Supabase Realtime Integration
 * Powers real-time messaging, presence, and live updates
 * Perfect for social/dating app features
 */

import { createClient } from '@/lib/supabase/client'
import { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { logger } from '@/lib/monitoring/logger'
import { metrics } from '@/lib/monitoring/metrics'

export type MessageInsert = {
  id?: string
  sender_id: string
  recipient_id: string
  content: string
  created_at?: string
  read: boolean
}

export type PresenceState = {
  user_id: string
  online_at: string
  status: 'online' | 'away' | 'busy'
}

/**
 * Subscribe to real-time messages for a conversation
 */
export function subscribeToMessages(
  conversationId: string,
  onMessage: (message: any) => void,
  onError?: (error: Error) => void
): RealtimeChannel {
  const supabase = createClient()
  
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on<MessageInsert>(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload: RealtimePostgresChangesPayload<MessageInsert>) => {
        const message = payload.new as MessageInsert
        logger.debug('New message received', {
          conversationId,
          messageId: message.id,
        })
        
        metrics.trackEvent('message.received', {
          conversationId,
          realtime: 'true',
        })
        
        onMessage(message)
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        logger.info('Subscribed to messages', { conversationId })
      } else if (status === 'CHANNEL_ERROR') {
        const error = new Error(`Channel error for conversation ${conversationId}`)
        logger.error('Realtime channel error', error, { conversationId })
        onError?.(error)
      }
    })

  return channel
}

/**
 * Subscribe to user presence (online status)
 */
export function subscribeToPresence(
  channelName: string,
  onPresenceChange: (presences: Record<string, PresenceState[]>) => void
): RealtimeChannel {
  const supabase = createClient()
  
  const channel = supabase
    .channel(channelName)
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<PresenceState>()
      logger.debug('Presence synced', {
        channelName,
        usersOnline: Object.keys(state).length,
      })
      onPresenceChange(state)
    })
    .subscribe()

  return channel
}

/**
 * Track user's own presence
 */
export async function trackPresence(
  channel: RealtimeChannel,
  userId: string,
  status: PresenceState['status'] = 'online'
): Promise<void> {
  const presenceState: PresenceState = {
    user_id: userId,
    online_at: new Date().toISOString(),
    status,
  }

  await channel.track(presenceState)
  
  logger.info('Presence tracked', { userId, status })
  metrics.trackEvent('presence.tracked', { userId, status })
}

/**
 * Untrack user's presence
 */
export async function untrackPresence(channel: RealtimeChannel): Promise<void> {
  await channel.untrack()
  logger.debug('Presence untracked')
}

/**
 * Subscribe to typing indicators
 */
export function subscribeToTyping(
  conversationId: string,
  onTyping: (userId: string, isTyping: boolean) => void
): RealtimeChannel {
  const supabase = createClient()
  
  const channel = supabase
    .channel(`typing:${conversationId}`)
    .on('broadcast', { event: 'typing' }, (payload) => {
      logger.debug('Typing indicator received', {
        conversationId,
        userId: payload.payload.user_id,
        isTyping: payload.payload.is_typing,
      })
      
      onTyping(payload.payload.user_id, payload.payload.is_typing)
    })
    .subscribe()

  return channel
}

/**
 * Broadcast typing indicator
 */
export async function broadcastTyping(
  channel: RealtimeChannel,
  userId: string,
  isTyping: boolean
): Promise<void> {
  await channel.send({
    type: 'broadcast',
    event: 'typing',
    payload: { user_id: userId, is_typing: isTyping },
  })
}

/**
 * Subscribe to read receipts
 */
export function subscribeToReadReceipts(
  conversationId: string,
  onRead: (messageId: string, userId: string) => void
): RealtimeChannel {
  const supabase = createClient()
  
  const channel = supabase
    .channel(`read:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload: any) => {
        if (payload.new.read && !payload.old.read) {
          logger.debug('Message read', {
            messageId: payload.new.id,
            conversationId,
          })
          
          onRead(payload.new.id, payload.new.sender_id)
        }
      }
    )
    .subscribe()

  return channel
}

/**
 * Subscribe to match notifications
 */
export function subscribeToMatches(
  userId: string,
  onMatch: (match: any) => void
): RealtimeChannel {
  const supabase = createClient()
  
  const channel = supabase
    .channel(`matches:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'matches',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        logger.info('New match received', {
          userId,
          matchId: payload.new.id,
        })
        
        metrics.trackEvent('match.received', { userId })
        onMatch(payload.new)
      }
    )
    .subscribe()

  return channel
}

/**
 * Unsubscribe from channel and clean up
 */
export async function unsubscribeChannel(channel: RealtimeChannel): Promise<void> {
  await channel.unsubscribe()
  logger.debug('Channel unsubscribed')
}

/**
 * Create a unified realtime manager for a conversation
 * Handles messages, presence, typing, and read receipts
 */
export class ConversationRealtimeManager {
  private channels: RealtimeChannel[] = []
  private conversationId: string
  private userId: string

  constructor(conversationId: string, userId: string) {
    this.conversationId = conversationId
    this.userId = userId
  }

  /**
   * Initialize all realtime subscriptions
   */
  initialize(callbacks: {
    onMessage?: (message: any) => void
    onTyping?: (userId: string, isTyping: boolean) => void
    onRead?: (messageId: string, userId: string) => void
    onPresenceChange?: (presences: Record<string, PresenceState[]>) => void
  }): void {
    // Subscribe to messages
    if (callbacks.onMessage) {
      const messageChannel = subscribeToMessages(
        this.conversationId,
        callbacks.onMessage
      )
      this.channels.push(messageChannel)
    }

    // Subscribe to typing indicators
    if (callbacks.onTyping) {
      const typingChannel = subscribeToTyping(
        this.conversationId,
        callbacks.onTyping
      )
      this.channels.push(typingChannel)
    }

    // Subscribe to read receipts
    if (callbacks.onRead) {
      const readChannel = subscribeToReadReceipts(
        this.conversationId,
        callbacks.onRead
      )
      this.channels.push(readChannel)
    }

    // Subscribe to presence
    if (callbacks.onPresenceChange) {
      const presenceChannel = subscribeToPresence(
        `presence:${this.conversationId}`,
        callbacks.onPresenceChange
      )
      this.channels.push(presenceChannel)
      
      // Track own presence
      trackPresence(presenceChannel, this.userId)
    }

    logger.info('Realtime manager initialized', {
      conversationId: this.conversationId,
      channelCount: this.channels.length,
    })
  }

  /**
   * Send typing indicator
   */
  async sendTyping(isTyping: boolean): Promise<void> {
    const typingChannel = this.channels.find((ch) =>
      ch.topic.startsWith(`typing:`)
    )
    
    if (typingChannel) {
      await broadcastTyping(typingChannel, this.userId, isTyping)
    }
  }

  /**
   * Update presence status
   */
  async updatePresence(status: PresenceState['status']): Promise<void> {
    const presenceChannel = this.channels.find((ch) =>
      ch.topic.startsWith(`presence:`)
    )
    
    if (presenceChannel) {
      await trackPresence(presenceChannel, this.userId, status)
    }
  }

  /**
   * Clean up all subscriptions
   */
  async cleanup(): Promise<void> {
    await Promise.all(
      this.channels.map((channel) => unsubscribeChannel(channel))
    )
    
    this.channels = []
    
    logger.info('Realtime manager cleaned up', {
      conversationId: this.conversationId,
    })
  }
}

/**
 * React hook for conversation realtime (client-side)
 * Usage in a component:
 * 
 * const { sendTyping, cleanup } = useConversationRealtime(
 *   conversationId,
 *   userId,
 *   {
 *     onMessage: (msg) => setMessages(prev => [...prev, msg]),
 *     onTyping: (userId, isTyping) => setTypingUsers(prev => ...),
 *   }
 * )
 */
export function createConversationRealtime(
  conversationId: string,
  userId: string
): ConversationRealtimeManager {
  return new ConversationRealtimeManager(conversationId, userId)
}
