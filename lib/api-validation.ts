import { z } from 'zod'
import { NextResponse } from 'next/server'

// Next.js 16: Advanced API validation schemas
export const MessageSchema = z.object({
  body: z.string().min(1).max(1000),
  convo: z.string().uuid(),
  sender: z.string().uuid()
})

export const UserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  full_name: z.string().min(1).max(100).optional()
})

export const MatchSchema = z.object({
  user1_id: z.string().uuid(),
  user2_id: z.string().uuid(),
  compatibility_score: z.number().min(0).max(100),
  match_type: z.enum(['ai', 'manual', 'boosted'])
})

export const ConversationSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  participants: z.array(z.string().uuid()).min(2).max(10),
  is_group: z.boolean().default(false)
})

// Validation middleware factory
export function withValidation<T>(schema: z.ZodSchema<T>, handler: (data: T, req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      const body = await req.json()
      const validatedData = schema.parse(body)
      return await handler(validatedData, req)
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { 
            error: 'Validation failed', 
            details: error.issues.map((e: any) => ({
              field: e.path.join('.'),
              message: e.message
            }))
          }, 
          { status: 400 }
        )
      }
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
  }
}

// Rate limiting with Redis (production)
export async function checkRateLimit(
  identifier: string, 
  limit: number = 100, 
  window: number = 60000
): Promise<{ allowed: boolean; remaining: number }> {
  // In production, use Redis:
  // const redis = getRedisClient()
  // const key = `rate-limit:${identifier}`
  // const current = await redis.incr(key)
  // if (current === 1) await redis.expire(key, window / 1000)
  // return { allowed: current <= limit, remaining: Math.max(0, limit - current) }
  
  // Development fallback
  return { allowed: true, remaining: limit }
}

// CORS configuration
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
}

export function handleCORS(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  return null
}
