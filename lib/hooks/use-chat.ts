'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { realtimeManager, type RealtimeMessage, type TypingIndicator } from '@/lib/supabase/realtime'
import { uploadChatMedia, compressImage } from '@/lib/supabase/storage'

export interface Message extends RealtimeMessage {
  sender?: {
    id: string
    full_name: string
    avatar_url: string
  }
}

export interface ChatState {
  messages: Message[]
  isLoading: boolean
  isSending: boolean
  isTyping: Map<string, boolean>
  hasMore: boolean
  error: string | null
}

export interface UseChatOptions {
  conversationId: string
  userId: string
  pageSize?: number
  autoMarkAsRead?: boolean
}

export function useChat({ conversationId, userId, pageSize = 50, autoMarkAsRead = true }: UseChatOptions) {
  const supabase = createClient()
  const [state, setState] = useState<ChatState>({
    messages: [],
    isLoading: true,
    isSending: false,
    isTyping: new Map(),
    hasMore: true,
    error: null,
  })
  
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastTypingSentRef = useRef<number>(0)

  // Load initial messages
  useEffect(() => {
    async function loadMessages() {
      setState(prev => ({ ...prev, isLoading: true, error: null }))

      try {
        const { data, error } = await supabase
          .from('messages')
          .select(`
            *,
            sender:profiles!sender_id(id, full_name, avatar_url)
          `)
          .eq('conversation_id', conversationId)
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(pageSize)

        if (error) throw error

        setState(prev => ({
          ...prev,
          messages: (data || []).reverse() as Message[],
          isLoading: false,
          hasMore: (data?.length || 0) >= pageSize,
        }))

        // Mark messages as read
        if (autoMarkAsRead && data && data.length > 0) {
          await markMessagesAsRead(data.map(m => m.id))
        }
      } catch (err: any) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: err.message || 'Failed to load messages',
        }))
      }
    }

    if (conversationId) {
      loadMessages()
    }
  }, [conversationId, pageSize, autoMarkAsRead])

  // Subscribe to realtime messages
  useEffect(() => {
    if (!conversationId) return

    const unsubscribe = realtimeManager.subscribeToMessages(
      conversationId,
      async (message) => {
        // Fetch sender info for new message
        const { data: sender } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .eq('id', message.sender_id)
          .single()

        const newMessage: Message = {
          ...message,
          sender: sender || undefined,
        }

        setState(prev => ({
          ...prev,
          messages: [...prev.messages, newMessage],
        }))

        // Mark as read if not from current user
        if (autoMarkAsRead && message.sender_id !== userId) {
          await markMessagesAsRead([message.id])
        }
      },
      (deletedId) => {
        setState(prev => ({
          ...prev,
          messages: prev.messages.filter(m => m.id !== deletedId),
        }))
      }
    )

    return unsubscribe
  }, [conversationId, userId, autoMarkAsRead])

  // Subscribe to typing indicators
  useEffect(() => {
    if (!conversationId) return

    const unsubscribe = realtimeManager.subscribeToTyping(
      conversationId,
      (indicator) => {
        if (indicator.user_id !== userId) {
          setState(prev => {
            const newTyping = new Map(prev.isTyping)
            if (indicator.is_typing) {
              newTyping.set(indicator.user_id, true)
            } else {
              newTyping.delete(indicator.user_id)
            }
            return { ...prev, isTyping: newTyping }
          })
        }
      }
    )

    return unsubscribe
  }, [conversationId, userId])

  // Load more messages (pagination)
  const loadMore = useCallback(async () => {
    if (!state.hasMore || state.isLoading) return

    const oldestMessage = state.messages[0]
    if (!oldestMessage) return

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!sender_id(id, full_name, avatar_url)
        `)
        .eq('conversation_id', conversationId)
        .eq('is_deleted', false)
        .lt('created_at', oldestMessage.created_at)
        .order('created_at', { ascending: false })
        .limit(pageSize)

      if (error) throw error

      setState(prev => ({
        ...prev,
        messages: [...(data || []).reverse() as Message[], ...prev.messages],
        hasMore: (data?.length || 0) >= pageSize,
      }))
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        error: err.message || 'Failed to load more messages',
      }))
    }
  }, [conversationId, state.messages, state.hasMore, state.isLoading, pageSize])

  // Send text message
  const sendMessage = useCallback(async (content: string, replyToId?: string) => {
    if (!content.trim()) return

    setState(prev => ({ ...prev, isSending: true, error: null }))

    try {
      const { data, error } = await supabase.rpc('send_message', {
        p_conversation_id: conversationId,
        p_sender_id: userId,
        p_content: content.trim(),
        p_message_type: 'text',
        p_reply_to_id: replyToId || null,
      })

      if (error) throw error

      // Stop typing indicator
      await setTyping(false)

      setState(prev => ({ ...prev, isSending: false }))
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        isSending: false,
        error: err.message || 'Failed to send message',
      }))
    }
  }, [conversationId, userId])

  // Send image message
  const sendImage = useCallback(async (file: File, caption?: string) => {
    setState(prev => ({ ...prev, isSending: true, error: null }))

    try {
      // Compress image before upload
      const compressedFile = await compressImage(file, 1200, 0.85)
      
      // Upload to storage
      const { url, error: uploadError } = await uploadChatMedia(
        conversationId,
        userId,
        compressedFile
      )

      if (uploadError) throw new Error(uploadError)

      // Send message with media
      const { error } = await supabase.rpc('send_message', {
        p_conversation_id: conversationId,
        p_sender_id: userId,
        p_content: caption || '',
        p_message_type: 'image',
        p_media_url: url,
        p_media_type: 'image',
      })

      if (error) throw error

      setState(prev => ({ ...prev, isSending: false }))
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        isSending: false,
        error: err.message || 'Failed to send image',
      }))
    }
  }, [conversationId, userId])

  // Set typing indicator with debounce
  const setTyping = useCallback(async (isTyping: boolean) => {
    const now = Date.now()
    
    // Debounce typing indicator to avoid spamming
    if (isTyping && now - lastTypingSentRef.current < 2000) {
      return
    }

    lastTypingSentRef.current = now

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Set typing status
    await realtimeManager.setTypingStatus(conversationId, userId, isTyping)

    // Auto-clear typing after 5 seconds
    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        realtimeManager.setTypingStatus(conversationId, userId, false)
      }, 5000)
    }
  }, [conversationId, userId])

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (messageIds: string[]) => {
    try {
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .in('id', messageIds)
        .neq('sender_id', userId)
        .is('read_at', null)
    } catch (err) {
      console.error('Failed to mark messages as read:', err)
    }
  }, [userId])

  // Delete message
  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_deleted: true })
        .eq('id', messageId)
        .eq('sender_id', userId)

      if (error) throw error

      setState(prev => ({
        ...prev,
        messages: prev.messages.filter(m => m.id !== messageId),
      }))
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        error: err.message || 'Failed to delete message',
      }))
    }
  }, [userId])

  // React to message
  const reactToMessage = useCallback(async (messageId: string, emoji: string) => {
    try {
      const { error } = await supabase
        .from('message_reactions')
        .upsert({
          message_id: messageId,
          user_id: userId,
          emoji,
        })

      if (error) throw error
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        error: err.message || 'Failed to react to message',
      }))
    }
  }, [userId])

  // Remove reaction
  const removeReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const { error } = await supabase
        .from('message_reactions')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', userId)
        .eq('emoji', emoji)

      if (error) throw error
    } catch (err: any) {
      console.error('Failed to remove reaction:', err)
    }
  }, [userId])

  // Cleanup
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  return {
    ...state,
    sendMessage,
    sendImage,
    setTyping,
    loadMore,
    deleteMessage,
    reactToMessage,
    removeReaction,
    markMessagesAsRead,
  }
}
