import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

// Enterprise video chat signaling server
const SignalingSchema = z.object({
  type: z.enum(['offer', 'answer', 'ice-candidate', 'join-room', 'leave-room']),
  room: z.string(),
  data: z.any(),
  userId: z.string()
})

// WebRTC room management
const rooms = new Map<string, Set<string>>()
const userSockets = new Map<string, any>()

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { type, room, data, userId } = SignalingSchema.parse(body)

    switch (type) {
      case 'join-room':
        return handleJoinRoom(room, userId)
      case 'leave-room':
        return handleLeaveRoom(room, userId)
      case 'offer':
      case 'answer':
      case 'ice-candidate':
        return handleSignaling(room, userId, type, data)
      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }
  } catch (error) {
    console.error('Video signaling error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function handleJoinRoom(room: string, userId: string) {
  if (!rooms.has(room)) {
    rooms.set(room, new Set())
  }

  const roomUsers = rooms.get(room)!
  
  if (roomUsers.size >= 2) {
    return NextResponse.json({ error: 'Room is full' }, { status: 400 })
  }

  roomUsers.add(userId)
  userSockets.set(userId, room)

  return NextResponse.json({
    success: true,
    roomUsers: Array.from(roomUsers),
    isInitiator: roomUsers.size === 1
  })
}

async function handleLeaveRoom(room: string, userId: string) {
  const roomUsers = rooms.get(room)
  if (roomUsers) {
    roomUsers.delete(userId)
    if (roomUsers.size === 0) {
      rooms.delete(room)
    }
  }
  userSockets.delete(userId)

  return NextResponse.json({ success: true })
}

async function handleSignaling(room: string, userId: string, type: string, data: any) {
  const roomUsers = rooms.get(room)
  if (!roomUsers) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  }

  // Find other user in room
  const otherUser = Array.from(roomUsers).find(id => id !== userId)
  if (!otherUser) {
    return NextResponse.json({ error: 'Other user not in room' }, { status: 404 })
  }

  // In production, this would use WebSockets or SSE to deliver to other user
  // For now, store for polling
  console.log(`Signaling ${type} from ${userId} to ${otherUser} in room ${room}`)

  return NextResponse.json({ success: true, targetUser: otherUser })
}

// Get room status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const room = searchParams.get('room')
  const userId = searchParams.get('userId')

  if (!room || !userId) {
    return NextResponse.json({ error: 'Room and userId required' }, { status: 400 })
  }

  const roomUsers = rooms.get(room) || new Set()
  const signalingMessages: any[] = [] // Would fetch from message store

  return NextResponse.json({
    roomUsers: Array.from(roomUsers),
    signalingMessages,
    isActive: roomUsers.has(userId)
  })
}
