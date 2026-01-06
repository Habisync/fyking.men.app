/**
 * Advanced rate limiting using Upstash Redis
 * Protects API routes and server actions from abuse
 * Based on Upstash and Vercel best practices
 */

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { logger } from '@/lib/monitoring/logger'

// Initialize Redis client
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

/**
 * Rate limiters for different use cases
 */

// Strict: For sensitive operations (login, signup, password reset)
export const strictRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '15 m'), // 5 requests per 15 minutes
  analytics: true,
  prefix: 'ratelimit:strict',
})

// Standard: For authenticated API routes
export const standardRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, '1 m'), // 30 requests per minute
  analytics: true,
  prefix: 'ratelimit:standard',
})

// Relaxed: For public API routes
export const relaxedRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, '1 m'), // 100 requests per minute
  analytics: true,
  prefix: 'ratelimit:relaxed',
})

// AI: For AI/LLM endpoints (expensive operations)
export const aiRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '1 h'), // 10 requests per hour
  analytics: true,
  prefix: 'ratelimit:ai',
})

/**
 * Rate limit middleware for API routes
 * 
 * Usage:
 * ```ts
 * export async function POST(req: Request) {
 *   const identifier = await getRateLimitIdentifier(req)
 *   const { success, limit, remaining, reset } = await checkRateLimit(identifier, 'strict')
 *   
 *   if (!success) {
 *     return rateLimitResponse(limit, remaining, reset)
 *   }
 *   
 *   // ... rest of your handler
 * }
 * ```
 */

export type RateLimitType = 'strict' | 'standard' | 'relaxed' | 'ai'

export async function checkRateLimit(
  identifier: string,
  type: RateLimitType = 'standard'
) {
  const limiter = getRateLimiter(type)
  
  try {
    const result = await limiter.limit(identifier)
    
    if (!result.success) {
      logger.warn('Rate limit exceeded', {
        identifier,
        type,
        limit: result.limit,
        remaining: result.remaining,
        reset: new Date(result.reset).toISOString(),
      })
    }
    
    return result
  } catch (error) {
    logger.error('Rate limit check failed', error as Error, {
      identifier,
      type,
    })
    
    // Fail open in case of Redis errors (don't block users)
    return {
      success: true,
      limit: 0,
      remaining: 0,
      reset: Date.now(),
      pending: Promise.resolve(),
    }
  }
}

/**
 * Get rate limiter by type
 */
function getRateLimiter(type: RateLimitType): Ratelimit {
  switch (type) {
    case 'strict':
      return strictRateLimit
    case 'standard':
      return standardRateLimit
    case 'relaxed':
      return relaxedRateLimit
    case 'ai':
      return aiRateLimit
    default:
      return standardRateLimit
  }
}

/**
 * Get rate limit identifier from request
 * Tries IP address, then falls back to user ID from session
 */
export async function getRateLimitIdentifier(req: Request): Promise<string> {
  // Try to get IP address
  const forwardedFor = req.headers.get('x-forwarded-for')
  const realIp = req.headers.get('x-real-ip')
  
  const ip = forwardedFor?.split(',')[0].trim() || realIp || 'unknown'
  
  // In production, you might want to use authenticated user ID instead
  // if (user?.id) return `user:${user.id}`
  
  return `ip:${ip}`
}

/**
 * Create rate limit error response
 */
export function rateLimitResponse(
  limit: number,
  remaining: number,
  reset: number
): Response {
  const resetDate = new Date(reset)
  const retryAfter = Math.ceil((reset - Date.now()) / 1000)
  
  return new Response(
    JSON.stringify({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please try again later.',
      limit,
      remaining,
      reset: resetDate.toISOString(),
      retryAfter,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': resetDate.toISOString(),
        'Retry-After': retryAfter.toString(),
      },
    }
  )
}

/**
 * Add rate limit headers to response
 */
export function addRateLimitHeaders(
  headers: Headers,
  result: { limit: number; remaining: number; reset: number }
): void {
  headers.set('X-RateLimit-Limit', result.limit.toString())
  headers.set('X-RateLimit-Remaining', result.remaining.toString())
  headers.set('X-RateLimit-Reset', new Date(result.reset).toISOString())
}

/**
 * Server action rate limit wrapper
 * 
 * Usage:
 * ```ts
 * export async function serverAction(formData: FormData) {
 *   await checkServerActionRateLimit('user-action-name')
 *   // ... rest of your action
 * }
 * ```
 */
export async function checkServerActionRateLimit(
  actionName: string,
  type: RateLimitType = 'standard'
): Promise<void> {
  // Get identifier from headers (in server action context)
  const identifier = `action:${actionName}`
  
  const result = await checkRateLimit(identifier, type)
  
  if (!result.success) {
    throw new Error(
      `Rate limit exceeded for ${actionName}. Please try again later.`
    )
  }
}

/**
 * Create custom rate limiter with specific configuration
 */
export function createCustomRateLimit(
  requests: number,
  window: `${number} ${'ms' | 's' | 'm' | 'h' | 'd'}`,
  prefix: string = 'ratelimit:custom'
): Ratelimit {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix,
  })
}

/**
 * Reset rate limit for a specific identifier (admin function)
 */
export async function resetRateLimit(
  identifier: string,
  type: RateLimitType = 'standard'
): Promise<void> {
  const prefixMap: Record<RateLimitType, string> = {
    strict: 'ratelimit:strict',
    standard: 'ratelimit:standard',
    relaxed: 'ratelimit:relaxed',
    ai: 'ratelimit:ai',
  }
  
  const prefix = prefixMap[type]
  const key = `${prefix}:${identifier}`
  
  try {
    await redis.del(key)
    logger.info('Rate limit reset', { identifier, type })
  } catch (error) {
    logger.error('Failed to reset rate limit', error as Error, {
      identifier,
      type,
    })
    throw error
  }
}
