/**
 * AI Auto-Reply System
 * Intelligent conversation assistance for social interactions
 * Uses OpenAI GPT-4 for context-aware responses
 */

import { OpenAI } from 'openai'
import { logger } from '@/lib/monitoring/logger'
import { metrics } from '@/lib/monitoring/metrics'
import { checkRateLimit, getRateLimitIdentifier } from '@/lib/security/rate-limiter'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
})

export interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: Date
}

export interface AutoReplyContext {
  userProfile?: {
    name?: string
    interests?: string[]
    bio?: string
  }
  conversationHistory: Message[]
  matchProfile?: {
    name?: string
    interests?: string[]
    bio?: string
  }
  tone?: 'casual' | 'friendly' | 'flirty' | 'professional'
}

/**
 * Generate AI auto-reply suggestions
 * Returns 3 suggested responses with different tones
 */
export async function generateAutoReplies(
  context: AutoReplyContext,
  userId: string
): Promise<string[]> {
  const startTime = Date.now()
  
  try {
    // Rate limit check
    const { success } = await checkRateLimit(`ai-reply:${userId}`, 'ai')
    if (!success) {
      throw new Error('AI auto-reply rate limit exceeded')
    }

    // Build system prompt
    const systemPrompt = buildSystemPrompt(context)
    
    // Build conversation history
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...context.conversationHistory.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
    ]

    // Get AI suggestions
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages,
      temperature: 0.8, // Higher for more creative responses
      max_tokens: 150,
      n: 3, // Generate 3 different responses
    })

    const suggestions = completion.choices
      .map((choice) => choice.message.content?.trim())
      .filter(Boolean) as string[]

    // Track metrics
    const duration = Date.now() - startTime
    metrics.trackPerformance({
      name: 'ai.auto_reply.generation',
      duration,
      metadata: {
        userId,
        suggestionsCount: suggestions.length,
        tokenUsage: completion.usage?.total_tokens,
      },
    })

    logger.info('Auto-replies generated', {
      userId,
      suggestionsCount: suggestions.length,
      duration,
    })

    return suggestions
  } catch (error) {
    logger.error('Failed to generate auto-replies', error as Error, { userId })
    metrics.trackError(error as Error, { feature: 'auto_reply', userId })
    
    // Return fallback responses
    return getFallbackReplies(context)
  }
}

/**
 * Generate a single customized reply
 */
export async function generateCustomReply(
  prompt: string,
  context: AutoReplyContext,
  userId: string
): Promise<string> {
  const startTime = Date.now()
  
  try {
    const { success } = await checkRateLimit(`ai-custom:${userId}`, 'ai')
    if (!success) {
      throw new Error('AI custom reply rate limit exceeded')
    }

    const systemPrompt = buildSystemPrompt(context)
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        ...context.conversationHistory.map((msg) => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
        })),
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 200,
    })

    const reply = completion.choices[0].message.content?.trim() || ''

    const duration = Date.now() - startTime
    metrics.trackPerformance({
      name: 'ai.custom_reply.generation',
      duration,
      metadata: { userId },
    })

    logger.info('Custom reply generated', { userId, duration })

    return reply
  } catch (error) {
    logger.error('Failed to generate custom reply', error as Error, { userId })
    throw error
  }
}

/**
 * Generate conversation starters
 * Helps users initiate conversations based on match profiles
 */
export async function generateConversationStarters(
  matchProfile: {
    name?: string
    interests?: string[]
    bio?: string
    photos?: { caption?: string }[]
  },
  userProfile: {
    name?: string
    interests?: string[]
  },
  userId: string
): Promise<string[]> {
  try {
    const { success } = await checkRateLimit(`ai-starters:${userId}`, 'ai')
    if (!success) {
      throw new Error('AI conversation starters rate limit exceeded')
    }

    const systemPrompt = `You are a dating app conversation starter generator. Generate 3 creative, personalized opening messages based on the match's profile. Make them:
1. Specific to their interests or bio
2. Friendly and engaging
3. Question-based to encourage response
4. Not generic or cliché

Match Profile:
Name: ${matchProfile.name || 'Unknown'}
Interests: ${matchProfile.interests?.join(', ') || 'Not specified'}
Bio: ${matchProfile.bio || 'Not specified'}

User Profile:
Name: ${userProfile.name || 'Unknown'}
Interests: ${userProfile.interests?.join(', ') || 'Not specified'}

Generate 3 different conversation starters. Each should be 1-2 sentences max.`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [{ role: 'system', content: systemPrompt }],
      temperature: 0.9,
      max_tokens: 200,
      n: 3,
    })

    const starters = completion.choices
      .map((choice) => choice.message.content?.trim())
      .filter(Boolean) as string[]

    logger.info('Conversation starters generated', {
      userId,
      startersCount: starters.length,
    })

    return starters
  } catch (error) {
    logger.error('Failed to generate conversation starters', error as Error, {
      userId,
    })
    
    return [
      "Hey! I noticed we both like similar things. What's your favorite?",
      "Hi! Your profile caught my eye. Tell me more about yourself!",
      "Hello! I'd love to get to know you better. How's your day going?",
    ]
  }
}

/**
 * Analyze conversation sentiment
 * Helps users understand conversation dynamics
 */
export async function analyzeConversationSentiment(
  messages: Message[]
): Promise<{
  overall: 'positive' | 'neutral' | 'negative'
  engagement: 'high' | 'medium' | 'low'
  suggestions: string[]
}> {
  try {
    const systemPrompt = `Analyze this conversation and provide:
1. Overall sentiment (positive/neutral/negative)
2. Engagement level (high/medium/low)
3. 2-3 suggestions for improving the conversation

Be concise and helpful.`

    const conversationText = messages
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join('\n')

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: conversationText },
      ],
      temperature: 0.3,
      max_tokens: 300,
    })

    const analysis = completion.choices[0].message.content || ''
    
    // Parse the analysis (simplified - in production, use structured output)
    return {
      overall: 'neutral',
      engagement: 'medium',
      suggestions: [analysis],
    }
  } catch (error) {
    logger.error('Failed to analyze sentiment', error as Error)
    
    return {
      overall: 'neutral',
      engagement: 'medium',
      suggestions: ['Keep the conversation flowing with open-ended questions!'],
    }
  }
}

/**
 * Build system prompt based on context
 */
function buildSystemPrompt(context: AutoReplyContext): string {
  const tone = context.tone || 'friendly'
  const userName = context.userProfile?.name || 'the user'
  const matchName = context.matchProfile?.name || 'the person'

  let prompt = `You are a helpful AI assistant generating reply suggestions for ${userName} in a dating app conversation with ${matchName}.

TONE: ${tone}
- casual: Relaxed, use contractions, emojis welcome
- friendly: Warm, engaging, interested
- flirty: Playful, charming, use light humor
- professional: Polite, respectful, thoughtful

GUIDELINES:
- Keep responses under 100 characters when possible
- Be authentic and personal
- Reference context from previous messages
- Ask engaging follow-up questions
- Avoid generic responses
- Never be inappropriate or offensive
- Match the energy of the conversation`

  if (context.userProfile?.interests?.length) {
    prompt += `\n\nUser's Interests: ${context.userProfile.interests.join(', ')}`
  }

  if (context.matchProfile?.interests?.length) {
    prompt += `\n\nMatch's Interests: ${context.matchProfile.interests.join(', ')}`
  }

  return prompt
}

/**
 * Fallback replies when AI fails
 */
function getFallbackReplies(context: AutoReplyContext): string[] {
  const tone = context.tone || 'friendly'
  
  const fallbacks = {
    casual: [
      "That's cool! Tell me more",
      "Haha nice! What else?",
      "Sounds fun! I'm down",
    ],
    friendly: [
      "That's interesting! I'd love to hear more about that.",
      "That sounds great! What do you enjoy most about it?",
      "I really appreciate you sharing that with me!",
    ],
    flirty: [
      "You're making me smile 😊 What else should I know?",
      "I like where this is going... tell me more",
      "You've got my attention 😉 Keep talking",
    ],
    professional: [
      "Thank you for sharing. I'd appreciate learning more.",
      "That's quite interesting. Could you elaborate?",
      "I value your perspective on this.",
    ],
  }

  return fallbacks[tone]
}

/**
 * Smart message timing suggestion
 * Analyzes best time to send a message based on match's activity
 */
export async function suggestMessageTiming(
  matchId: string,
  userId: string
): Promise<{
  suggested: Date
  reason: string
}> {
  // In production, analyze match's activity patterns
  // For now, return a sensible default
  
  const now = new Date()
  const suggestedHour = 19 // 7 PM - typical active time
  const suggested = new Date(now)
  suggested.setHours(suggestedHour, 0, 0, 0)
  
  if (suggested < now) {
    suggested.setDate(suggested.getDate() + 1)
  }

  return {
    suggested,
    reason: 'Based on typical activity patterns, this is a great time to message!',
  }
}
