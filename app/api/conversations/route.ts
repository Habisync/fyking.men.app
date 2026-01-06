import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const CreateConversationSchema = z.object({
  participantIds: z.array(z.string()).min(1),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      console.error('Authentication error:', authError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { participantIds } = CreateConversationSchema.parse(body)

    // Ensure current user is included
    if (!participantIds.includes(user.id)) {
      participantIds.push(user.id)
    }

    // Check if conversation already exists between these users
    const { data: existingConversations } = await supabase
      .from('conversations')
      .select('id, participants')
      .contains('participants', participantIds)

    if (existingConversations && existingConversations.length > 0) {
      return NextResponse.json({ 
        conversation: existingConversations[0],
        message: 'Conversation already exists' 
      })
    }

    // Create new conversation
    const { data: conversation, error } = await (supabase as any)
      .from('conversations')
      .insert({
        participants: participantIds
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ conversation })
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's conversations with last message info
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select(`
        *,
        messages!left(
          id,
          content,
          created_at,
          sender_id,
          receiver_id,
          read_at
        ),
        participants!inner(
          id,
          name,
          username,
          avatar,
          is_online,
          last_seen
        )
      `)
      .contains('participants', [user.id])
      .order('updated_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform data to match expected format
    const transformedConversations = conversations?.map(conv => {
      const otherParticipants = (conv as any).participants?.filter((p: any) => p.id !== user.id) || []
      const lastMessage = (conv as any).messages?.[0]
      
      return {
        id: conv.id,
        user: otherParticipants[0], // For 1-on-1 conversations
        lastMessage: lastMessage?.content || 'No messages yet',
        timestamp: lastMessage?.created_at || conv.created_at,
        unreadCount: (conv as any).messages?.filter((m: any) => 
          m.receiver_id === user.id && !m.read_at
        ).length || 0
      }
    })

    return NextResponse.json({ conversations: transformedConversations })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
