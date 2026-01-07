'use client'

import { useState, useRef, useEffect, FormEvent } from 'react'
import { useChat, type Message } from '@/lib/hooks/use-chat'
import { useUserOnlineStatus } from '@/lib/hooks/use-presence'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Send,
  Image as ImageIcon,
  Smile,
  MoreVertical,
  Phone,
  Video,
  ArrowLeft,
  Check,
  CheckCheck,
} from 'lucide-react'

interface ChatWindowProps {
  conversationId: string
  userId: string
  otherUser: {
    id: string
    full_name: string
    avatar_url?: string
  }
  onBack?: () => void
}

export function ChatWindow({ conversationId, userId, otherUser, onBack }: ChatWindowProps) {
  const {
    messages,
    isLoading,
    isSending,
    isTyping,
    sendMessage,
    sendImage,
    setTyping,
    loadMore,
    hasMore,
  } = useChat({ conversationId, userId })

  const { isOnline, formatLastSeen } = useUserOnlineStatus(otherUser.id)
  
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle infinite scroll for loading more messages
  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop } = containerRef.current
      if (scrollTop === 0 && hasMore && !isLoading) {
        loadMore()
      }
    }
  }

  // Handle message submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isSending) return

    await sendMessage(inputValue)
    setInputValue('')
  }

  // Handle input change with typing indicator
  const handleInputChange = (value: string) => {
    setInputValue(value)
    if (value.trim()) {
      setTyping(true)
    }
  }

  // Handle image selection
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await sendImage(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Format message time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // Check if message is from current user
  const isOwnMessage = (message: Message) => message.sender_id === userId

  // Get typing users (excluding current user)
  const typingUsers = Array.from(isTyping.entries())
    .filter(([uid, typing]) => uid !== userId && typing)
    .map(([uid]) => uid)

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b bg-card">
        {onBack && (
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        
        <Avatar className="h-10 w-10">
          <AvatarImage src={otherUser.avatar_url} alt={otherUser.full_name} />
          <AvatarFallback>{otherUser.full_name?.[0]}</AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <h3 className="font-semibold">{otherUser.full_name}</h3>
          <p className={`text-sm ${isOnline ? 'text-green-500' : 'text-muted-foreground'}`}>
            {formatLastSeen()}
          </p>
        </div>
        
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon">
            <Phone className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Video className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {isLoading && (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${isOwnMessage(message) ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-2 max-w-[75%] ${isOwnMessage(message) ? 'flex-row-reverse' : ''}`}>
              {!isOwnMessage(message) && (
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={message.sender?.avatar_url} />
                  <AvatarFallback>{message.sender?.full_name?.[0]}</AvatarFallback>
                </Avatar>
              )}
              
              <div className={`space-y-1 ${isOwnMessage(message) ? 'items-end' : 'items-start'}`}>
                <div
                  className={`px-4 py-2 rounded-2xl ${
                    isOwnMessage(message)
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-muted rounded-bl-sm'
                  }`}
                >
                  {message.media_url && message.media_type === 'image' && (
                    <img
                      src={message.media_url}
                      alt="Shared image"
                      className="max-w-full rounded-lg mb-2"
                    />
                  )}
                  {message.content && <p className="text-sm">{message.content}</p>}
                </div>
                
                <div className={`flex items-center gap-1 text-xs text-muted-foreground ${
                  isOwnMessage(message) ? 'justify-end' : ''
                }`}>
                  <span>{formatTime(message.created_at)}</span>
                  {isOwnMessage(message) && (
                    message.read_at ? (
                      <CheckCheck className="h-3 w-3 text-blue-500" />
                    ) : (
                      <Check className="h-3 w-3" />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={otherUser.avatar_url} />
              <AvatarFallback>{otherUser.full_name?.[0]}</AvatarFallback>
            </Avatar>
            <div className="bg-muted px-4 py-2 rounded-2xl rounded-bl-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t bg-card">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageSelect}
          />
          
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon className="h-5 w-5" />
          </Button>
          
          <Button type="button" variant="ghost" size="icon">
            <Smile className="h-5 w-5" />
          </Button>
          
          <Input
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
            disabled={isSending}
          />
          
          <Button
            type="submit"
            size="icon"
            disabled={!inputValue.trim() || isSending}
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </div>
  )
}
