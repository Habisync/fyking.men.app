'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Search, MessageCircle } from 'lucide-react'

interface Conversation {
  id: string
  participant_1: string
  participant_2: string
  last_message_at: string
  other_user: {
    id: string
    full_name: string
    avatar_url?: string
    is_online?: boolean
  }
  last_message?: {
    content: string
    sender_id: string
    created_at: string
    read_at?: string
  }
  unread_count: number
}

interface ConversationListProps {
  userId: string
  selectedId?: string
  onSelect: (conversation: Conversation) => void
}

export function ConversationList({ userId, selectedId, onSelect }: ConversationListProps) {
  const supabase = createClient()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const fetchConversations = useCallback(async () => {
    setIsLoading(true)

    try {
      // Get conversations where user is a participant
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          participant_1_profile:profiles!participant_1(id, full_name, avatar_url, is_online),
          participant_2_profile:profiles!participant_2(id, full_name, avatar_url, is_online)
        `)
        .or(`participant_1.eq.${userId},participant_2.eq.${userId}`)
        .order('last_message_at', { ascending: false })

      if (error) throw error

      // Get last message and unread count for each conversation
      const conversationsWithDetails = await Promise.all(
        (data || []).map(async (conv) => {
          const otherUserId = conv.participant_1 === userId ? conv.participant_2 : conv.participant_1
          const otherUserProfile = conv.participant_1 === userId 
            ? conv.participant_2_profile 
            : conv.participant_1_profile

          // Get last message
          const { data: lastMessage } = await supabase
            .from('messages')
            .select('content, sender_id, created_at, read_at')
            .eq('conversation_id', conv.id)
            .eq('is_deleted', false)
            .order('created_at', { ascending: false })
            .limit(1)
            .single()

          // Get unread count
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .neq('sender_id', userId)
            .is('read_at', null)

          return {
            id: conv.id,
            participant_1: conv.participant_1,
            participant_2: conv.participant_2,
            last_message_at: conv.last_message_at,
            other_user: otherUserProfile,
            last_message: lastMessage || undefined,
            unread_count: count || 0,
          }
        })
      )

      setConversations(conversationsWithDetails)
    } catch (err) {
      console.error('Failed to fetch conversations:', err)
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchConversations()
  }, [fetchConversations])

  // Subscribe to new messages
  useEffect(() => {
    const channel = supabase
      .channel('conversation-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations()
        }
      )
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [fetchConversations])

  // Filter conversations by search
  const filteredConversations = conversations.filter((conv) =>
    conv.other_user?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Format last message time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
  }

  // Truncate last message
  const truncateMessage = (text: string, maxLength: number = 40) => {
    if (!text) return ''
    if (text.length <= maxLength) return text
    return text.slice(0, maxLength) + '...'
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-xl font-bold mb-4">Messages</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg">No conversations yet</h3>
            <p className="text-muted-foreground text-sm">
              Match with someone to start chatting
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredConversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => onSelect(conversation)}
                className={`w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors text-left ${
                  selectedId === conversation.id ? 'bg-accent' : ''
                }`}
              >
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarImage
                      src={conversation.other_user?.avatar_url}
                      alt={conversation.other_user?.full_name}
                    />
                    <AvatarFallback>
                      {conversation.other_user?.full_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  {conversation.other_user?.is_online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-semibold truncate ${
                      conversation.unread_count > 0 ? 'text-foreground' : 'text-foreground'
                    }`}>
                      {conversation.other_user?.full_name}
                    </span>
                    <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                      {conversation.last_message && formatTime(conversation.last_message.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate ${
                      conversation.unread_count > 0
                        ? 'text-foreground font-medium'
                        : 'text-muted-foreground'
                    }`}>
                      {conversation.last_message
                        ? (conversation.last_message.sender_id === userId ? 'You: ' : '') +
                          truncateMessage(conversation.last_message.content)
                        : 'No messages yet'}
                    </p>
                    {conversation.unread_count > 0 && (
                      <Badge variant="default" className="ml-2 h-5 min-w-[20px] flex items-center justify-center">
                        {conversation.unread_count}
                      </Badge>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
