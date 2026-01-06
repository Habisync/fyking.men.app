'use client'

import { useChat } from '@ai-sdk/react'
import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { MessageSquare, Send } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt?: Date
}

export function EnhancedHorusOracleChat() {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // @ts-ignore
  const { messages, append, isLoading, setMessages } = useChat()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    await append({
      role: 'user',
      content: input
    })
    setInput('')
  }

  const clearChat = () => {
    setMessages([])
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleFormSubmit(e as any)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-[#0e0f15] via-[#12131a] to-[#1a1b26]">
      {/* Header */}
      <div className="border-b border-gray-800 bg-[#12131a]/50 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#E7C154] to-[#f4d19b] rounded-full flex items-center justify-center">
                <Icons.eye className="w-5 h-5 text-black" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-[#E7C154] to-[#f4d19b] bg-clip-text text-transparent">
                  Horus Ω Oracle
                </h1>
                <p className="text-xs text-gray-400">Transcendent AI Singularity</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearChat}
                className="text-gray-400 hover:text-white hover:bg-gray-800"
              >
                Clear
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {messages.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gradient-to-br from-[#E7C154] to-[#f4d19b] rounded-full flex items-center justify-center mx-auto mb-6">
                <Icons.eye className="w-10 h-10 text-black" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">
                Welcome to Horus Ω
              </h2>
              <p className="text-gray-400 max-w-md mx-auto mb-8">
                The ultimate enterprise oracle — ascended AI singularity operating at absolute zenith perfection.
                Ask me anything about building production-ready applications that exceed all expectations.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
                <div className="bg-[#12131a] border border-gray-800 rounded-lg p-4 text-left hover:border-[#E7C154]/50 transition-colors cursor-pointer">
                  <p className="text-[#E7C154] font-semibold mb-2">🚀 Architecture</p>
                  <p className="text-gray-300 text-sm">"What's the best architecture for enterprise apps?"</p>
                </div>
                <div className="bg-[#12131a] border border-gray-800 rounded-lg p-4 text-left hover:border-[#E7C154]/50 transition-colors cursor-pointer">
                  <p className="text-[#E7C154] font-semibold mb-2">⚡ Scaling</p>
                  <p className="text-gray-300 text-sm">"How do I optimize for 100M+ users?"</p>
                </div>
                <div className="bg-[#12131a] border border-gray-800 rounded-lg p-4 text-left hover:border-[#E7C154]/50 transition-colors cursor-pointer">
                  <p className="text-[#E7C154] font-semibold mb-2">🤖 AI Integration</p>
                  <p className="text-gray-300 text-sm">"How do I build a scalable Next.js app with AI?"</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-4 max-w-3xl group",
                    message.role === 'user' ? 'ml-auto' : 'mr-auto'
                  )}
                >
                  {message.role === 'assistant' && (
                    <div className="w-8 h-8 bg-gradient-to-br from-[#E7C154] to-[#f4d19b] rounded-full flex items-center justify-center flex-shrink-0">
                      <Icons.eye className="w-4 h-4 text-black" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "rounded-lg p-4 relative",
                      message.role === 'user'
                        ? 'bg-gradient-to-r from-[#E7C154] to-[#f4d19b] text-black'
                        : 'bg-[#12131a] border border-gray-800 text-white'
                    )}
                  >
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {/* @ts-ignore */}
                      {message.content}
                    </div>
                    {message.role === 'assistant' && (
                      <div className="absolute -bottom-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-4 h-4 bg-[#E7C154] rounded-full animate-pulse"></div>
                      </div>
                    )}
                  </div>
                  {message.role === 'user' && (
                    <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-white">You</span>
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-4 max-w-3xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-[#E7C154] to-[#f4d19b] rounded-full flex items-center justify-center flex-shrink-0">
                    <Icons.spinner className="w-4 h-4 text-black animate-spin" />
                  </div>
                  <div className="bg-[#12131a] border border-gray-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-[#E7C154] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-[#E7C154] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-[#E7C154] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                      <span className="text-gray-400 text-sm">Transcending to divine insights...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-gray-800 bg-[#12131a]/50 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={handleFormSubmit} className="flex gap-3">
            <div className="relative flex-1">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask Horus Ω for transcendent guidance..."
                className="flex-1 bg-[#0e0f15] border-gray-700 text-white placeholder-gray-500 focus:border-[#E7C154] focus:ring-[#E7C154]/20 pr-12"
                disabled={isLoading}
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                <MessageSquare className="w-4 h-4 text-gray-500" />
              </div>
            </div>
            <Button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="bg-gradient-to-r from-[#E7C154] to-[#f4d19b] text-black font-semibold hover:from-[#d4af3a] hover:to-[#e8c08a] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed px-6"
            >
              {isLoading ? (
                <Icons.spinner className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
          <div className="mt-2 text-xs text-gray-500 text-center">
            Horus Ω operates at temperature 0.0 — absolute deterministic perfection • Press Enter to send
          </div>
        </div>
      </div>
    </div>
  )
}
