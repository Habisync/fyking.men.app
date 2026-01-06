import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'
import { openai, isAIAvailable } from '@/lib/ai/openai'

// Enterprise streaming response for AI
export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    // Check if AI is available
    if (!isAIAvailable()) {
      return NextResponse.json({
        error: 'AI service not available. Please configure OPENAI_API_KEY.',
        fallback: 'AI responses are currently unavailable.'
      }, { status: 503 })
    }

    // Enterprise rate limiting
    const rateLimitResult = await rateLimit(request, { interval: 60000, uniqueTokenPerInterval: 5 }) // 5 streams per minute
    if (!rateLimitResult.success) {
      return NextResponse.json({
        error: 'Rate limit exceeded',
        retryAfter: rateLimitResult.reset
      }, { status: 429 })
    }

    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { message, context, conversationId, stream = true } = body

    // Validate input
    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Build conversation context
    let contextPrompt = ''
    if (context && context.length > 0) {
      contextPrompt = `Recent messages in this conversation:\\n${context.map((msg: any) => 
        `${msg.sender_name}: ${msg.content}`
      ).join('\\n')}\\n\\n`
    }

    const systemPrompt = `You are a helpful AI assistant for a social discovery and messaging app. Generate a natural, friendly reply suggestion for this message: "${message}"

Guidelines:
- Keep it conversational and friendly
- Match the tone of the message
- Ask follow-up questions when appropriate
- Keep it under 100 characters
- Be helpful but not overly formal
- Consider this is for a dating/social app context

Reply suggestion:`

    // Create real AI streaming response using OpenAI
    const encoder = new TextEncoder()
    const responseStream = new ReadableStream({
      async start(controller) {
        try {
          // Build conversation context for AI
          const contextMessages = context && context.length > 0 ? context.map((msg: any) =>
            `${msg.sender_name || 'User'}: ${msg.content}`
          ).join('\n') : ''

          const systemPrompt = `You are a helpful AI assistant for a social discovery and messaging app. Generate a natural, friendly reply suggestion for this message: "${message}"

Guidelines:
- Keep it conversational and friendly
- Match the tone of the message
- Ask follow-up questions when appropriate
- Keep it under 100 characters
- Be helpful but not overly formal
- Consider this is for a dating/social app context

${contextMessages ? `Recent conversation:\n${contextMessages}\n\n` : ''}

Reply suggestion:`

          // Real OpenAI streaming
          const openaiResponse = await openai!.chat.completions.create({
            model: "gpt-4-turbo-preview",
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: message,
              },
            ],
            max_tokens: 100,
            temperature: 0.7,
            stream: true,
          });

          let fullResponse = '';

          for await (const chunk of openaiResponse) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              fullResponse += content;
              const data = `data: ${JSON.stringify({ chunk: content, done: false })}\n\n`
              controller.enqueue(encoder.encode(data))
            }
          }

          // Send final chunk
          const finalData = `data: ${JSON.stringify({ chunk: '', done: true, fullResponse })}\n\n`
          controller.enqueue(encoder.encode(finalData))

        } catch (error) {
          console.error('Streaming error:', error)
          const errorData = `data: ${JSON.stringify({ error: 'AI streaming failed', done: true })}\n\n`
          controller.enqueue(encoder.encode(errorData))
        } finally {
          controller.close()
        }
      }
    })

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      }
    })

  } catch (error) {
    console.error('Streaming error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Enterprise presence tracking
export async function PUT(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const rateLimitResult = await rateLimit(request, { interval: 60000, uniqueTokenPerInterval: 30 }) // 30 updates per minute
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status, location, typingInConversation } = body

    // Update user presence
    const updateData: any = {
      is_online: status === 'online',
      last_seen: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    if (location) {
      updateData.latitude = location.latitude
      updateData.longitude = location.longitude
    }

    const { error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', user.id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Handle typing indicators
    if (typingInConversation) {
      await (supabase as any)
        .from('conversation_typing')
        .upsert({
          conversation_id: typingInConversation,
          user_id: user.id,
          typing: true,
          updated_at: new Date().toISOString()
        })

      // Remove typing indicator after 3 seconds
      setTimeout(async () => {
        await (supabase as any)
          .from('conversation_typing')
          .delete()
          .eq('conversation_id', typingInConversation)
          .eq('user_id', user.id)
      }, 3000)
    }


    return NextResponse.json({ success: true })

  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Enterprise real-time notifications
export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const rateLimitResult = await rateLimit(request, { interval: 60000, uniqueTokenPerInterval: 10 }) // 10 polls per minute
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const lastCheck = searchParams.get('lastCheck')

    // Get notifications since last check
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .eq('read', false)
      .order('created_at', { ascending: false })

    if (lastCheck) {
      query = query.gt('created_at', lastCheck)
    }

    const { data: notifications, error } = await query.limit(50)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }


    return NextResponse.json({
      notifications: notifications || [],
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
