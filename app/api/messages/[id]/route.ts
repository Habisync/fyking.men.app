import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { withValidation, MessageSchema, handleCORS, corsHeaders, checkRateLimit } from '@/lib/api-validation'

// Next.js 16: Advanced API route with validation and rate limiting
export async function POST(req: Request, {
  params,
}: {
  params: Promise<{ id: string }>
}) {
  // Handle CORS
  const corsResponse = handleCORS(req)
  if (corsResponse) return corsResponse

  const { id } = await params
  
  // Rate limiting check
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : 'unknown'
  const rateLimit = await checkRateLimit(`messages:${ip}`, 50, 60000)
  
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded', retryAfter: 60 },
      { status: 429, headers: corsHeaders }
    )
  }

  return withValidation(MessageSchema.omit({ sender: true }), async (data, request) => {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      )
    }

    // Validate conversation access
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('id, participants')
      .eq('id', id)
      .contains('participants', [user.id])
      .single()

    if (convError || !conversation) {
      return NextResponse.json(
        { error: 'Conversation not found or access denied' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Insert message with enhanced data
    const { error } = await supabase.from('messages').insert({
      convo: id,
      sender: user.id,
      body: data.body,
      created_at: new Date().toISOString(),
      read_by: [user.id], // Mark as read by sender
      metadata: {
        ip,
        user_agent: req.headers.get('user-agent'),
        rate_limit_remaining: rateLimit.remaining
      }
    })

    if (error) {
      console.error('Message insertion error:', error)
      return NextResponse.json(
        { error: 'Failed to send message', details: error.message },
        { status: 500, headers: corsHeaders }
      )
    }

    // Trigger real-time update
    await supabase.channel(`conversation:${id}`).send({
      type: 'broadcast',
      event: 'new_message',
      payload: {
        conversation_id: id,
        sender_id: user.id,
        timestamp: new Date().toISOString()
      }
    })

    return NextResponse.json(
      { 
        success: true,
        message: 'Message sent successfully',
        rate_limit_remaining: rateLimit.remaining
      },
      { headers: corsHeaders }
    )
  })(req)
}

// GET method for fetching messages
export async function GET(req: Request, {
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const corsResponse = handleCORS(req)
  if (corsResponse) return corsResponse

  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: corsHeaders }
    )
  }

  // Validate conversation access
  const { data: conversation, error: convError } = await supabase
    .from('conversations')
    .select('id, participants')
    .eq('id', id)
    .contains('participants', [user.id])
    .single()

  if (convError || !conversation) {
    return NextResponse.json(
      { error: 'Conversation not found or access denied' },
      { status: 404, headers: corsHeaders }
    )
  }

  // Fetch messages with pagination
  const url = new URL(req.url)
  const page = parseInt(url.searchParams.get('page') || '1')
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100)
  const offset = (page - 1) * limit

  const { data: messages, error } = await supabase
    .from('messages')
    .select('*')
    .eq('convo', id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    console.error('Message fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages', details: error.message },
      { status: 500, headers: corsHeaders }
    )
  }

  return NextResponse.json(
    {
      messages: messages || [],
      pagination: {
        page,
        limit,
        has_more: messages?.length === limit
      }
    },
    { headers: corsHeaders }
  )
}
