import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { withValidation, ConversationSchema, handleCORS, corsHeaders, checkRateLimit } from '@/lib/api-validation'

// Next.js 16: Enhanced conversations API with enterprise patterns
export async function GET(req: Request) {
  const corsResponse = handleCORS(req)
  if (corsResponse) return corsResponse

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: corsHeaders }
    )
  }

  const url = new URL(req.url)
  const page = parseInt(url.searchParams.get('page') || '1')
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 50)
  const offset = (page - 1) * limit
  const search = url.searchParams.get('search')

  let query = supabase
    .from('conversations')
    .select(`
      *,
      messages:messages(count),
      participants:profiles!conversations_participants_fkey(id, full_name, avatar_url)
    `)
    .contains('participants', [user.id])
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (search) {
    query = query.ilike('title', `%${search}%`)
  }

  const { data: conversations, error } = await query

  if (error) {
    console.error('Conversations fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch conversations', details: error.message },
      { status: 500, headers: corsHeaders }
    )
  }

  return NextResponse.json(
    {
      conversations: conversations || [],
      pagination: {
        page,
        limit,
        has_more: conversations?.length === limit
      }
    },
    { headers: corsHeaders }
  )
}

export async function POST(req: Request) {
  const corsResponse = handleCORS(req)
  if (corsResponse) return corsResponse

  // Rate limiting
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : 'unknown'
  const rateLimit = await checkRateLimit(`conversations:${ip}`, 10, 60000)
  
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded', retryAfter: 60 },
      { status: 429, headers: corsHeaders }
    )
  }

  return withValidation(ConversationSchema, async (data, request) => {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      )
    }

    // Validate all participants exist
    const { data: participants, error: participantError } = await supabase
      .from('profiles')
      .select('id')
      .in('id', data.participants)

    if (participantError || participants?.length !== data.participants.length) {
      return NextResponse.json(
        { error: 'One or more participants not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Create conversation
    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        title: data.title,
        participants: [...data.participants, user.id],
        is_group: data.is_group,
        created_by: user.id,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Conversation creation error:', error)
      return NextResponse.json(
        { error: 'Failed to create conversation', details: error.message },
        { status: 500, headers: corsHeaders }
      )
    }

    // Create notifications for other participants
    const notifications = data.participants
      .filter((participantId: string) => participantId !== user.id)
      .map((participantId: string) => ({
        user_id: participantId,
        type: 'conversation_invite',
        title: 'New Conversation',
        content: `You've been added to a new conversation${data.title ? `: ${data.title}` : ''}`,
        data: { conversation_id: conversation.id }
      }))

    if (notifications.length > 0) {
      await supabase.from('notifications').insert(notifications)
    }

    return NextResponse.json(
      {
        conversation,
        message: 'Conversation created successfully',
        rate_limit_remaining: rateLimit.remaining
      },
      { headers: corsHeaders }
    )
  })(req)
}