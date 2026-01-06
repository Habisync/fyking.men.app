'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { HorusAnalytics } from '@/lib/horus-analytics'

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  message_type: 'text' | 'image' | 'system'
  created_at: string
  read_at?: string
  sender: {
    id: string
    full_name: string
    avatar_url?: string
  }
}

interface Conversation {
  id: string
  participant_1: string
  participant_2: string
  created_at: string
  last_message_at: string
  other_user: {
    id: string
    full_name: string
    avatar_url?: string
    last_active: string
  }
  last_message?: Message
  unread_count: number
}

interface UseMessagesReturn {
  conversations: Conversation[]
  messages: Message[]
  loading: boolean
  error: string | null
  selectedConversation: string | null
  sendMessage: (content: string, type?: 'text' | 'image') => Promise<void>
  selectConversation: (conversationId: string) => Promise<void>
  createConversation: (userId: string) => Promise<string>
  markAsRead: (conversationId: string) => Promise<void>
  refreshConversations: () => Promise<void>
}

export function useMessages(): UseMessagesReturn {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)

  const supabase = createClient()

  const fetchConversations = useCallback(async () => {
    try {
      setError(null)

      const response = await fetch('/api/conversations')
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch conversations')
      }

      setConversations(result.conversations || [])
      HorusAnalytics.trackEvent({
        type: 'conversations_loaded',
        data: { count: result.conversations?.length || 0 }
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load conversations'
      setError(message)
      console.error('useMessages error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) return

    try {
      const response = await fetch(`/api/messages?conversationId=${conversationId}`)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch messages')
      }

      setMessages(result.messages || [])
      HorusAnalytics.trackEvent({
        type: 'messages_loaded',
        data: { conversation_id: conversationId, count: result.messages?.length || 0 }
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load messages'
      setError(message)
      console.error('fetchMessages error:', err)
    }
  }, [])

  const selectConversation = useCallback(async (conversationId: string) => {
    setSelectedConversation(conversationId)
    await fetchMessages(conversationId)
    await markAsRead(conversationId)
  }, [fetchMessages])

  const sendMessage = useCallback(async (content: string, type: 'text' | 'image' = 'text') => {
    if (!selectedConversation) {
      throw new Error('No conversation selected')
    }

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation,
          content,
          messageType: type
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send message')
      }

      // Add the new message to the current messages
      setMessages(prev => [...prev, result.message])

      // Update the conversation's last message
      setConversations(prev => prev.map(conv =>
        conv.id === selectedConversation
          ? { ...conv, last_message: result.message, last_message_at: new Date().toISOString() }
          : conv
      ))

      HorusAnalytics.trackEvent({
        type: 'message_sent',
        data: {
          conversation_id: selectedConversation,
          message_type: type,
          length: content.length
        }
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send message'
      setError(message)
      throw new Error(message)
    }
  }, [selectedConversation])

  const createConversation = useCallback(async (userId: string): Promise<string> => {
    try {
      // First check if conversation already exists
      const existingConv = conversations.find(conv =>
        conv.participant_1 === userId || conv.participant_2 === userId
      )

      if (existingConv) {
        await selectConversation(existingConv.id)
        return existingConv.id
      }

      // Create new conversation
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          participant_1: (await supabase.auth.getUser()).data.user!.id,
          participant_2: userId
        })
        .select()
        .single()

      if (error) throw error

      // Refresh conversations
      await fetchConversations()
      await selectConversation(data.id)

      HorusAnalytics.trackEvent({
        type: 'conversation_created',
        data: { with_user_id: userId }
      })

      return data.id

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create conversation'
      setError(message)
      throw new Error(message)
    }
  }, [conversations, selectConversation, fetchConversations])

  const markAsRead = useCallback(async (conversationId: string) => {
    try {
      await fetch('/api/messages/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId })
      })

      // Update local state
      setConversations(prev => prev.map(conv =>
        conv.id === conversationId
          ? { ...conv, unread_count: 0 }
          : conv
      ))

    } catch (err) {
      console.error('markAsRead error:', err)
      // Don't throw error for read receipts
    }
  }, [])

  const refreshConversations = useCallback(async () => {
    await fetchConversations()
  }, [fetchConversations])

  // Set up real-time subscriptions
  useEffect(() => {
    fetchConversations()

    // Subscribe to new messages
    const messagesSubscription = supabase
      .channel('messages')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages'
      }, (payload) => {
        const newMessage = payload.new as Message

        // If message is in current conversation, add it
        if (selectedConversation === newMessage.conversation_id) {
          setMessages(prev => [...prev, newMessage])
        }

        // Update conversation last message
        setConversations(prev => prev.map(conv =>
          conv.id === newMessage.conversation_id
            ? {
                ...conv,
                last_message: newMessage,
                last_message_at: newMessage.created_at,
                unread_count: conv.id !== selectedConversation ? conv.unread_count + 1 : 0
              }
            : conv
        ))

        // Play notification sound for new messages not in current conversation
        if (selectedConversation !== newMessage.conversation_id) {
          // Could play sound here
          HorusAnalytics.trackEvent({
            type: 'message_notification',
            data: { conversation_id: newMessage.conversation_id }
          })
        }
      })
      .subscribe()

    return () => {
      messagesSubscription.unsubscribe()
    }
  }, [selectedConversation])

  return {
    conversations,
    messages,
    loading,
    error,
    selectedConversation,
    sendMessage,
    selectConversation,
    createConversation,
    markAsRead,
    refreshConversations,
  }
}