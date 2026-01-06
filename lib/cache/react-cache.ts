/**
 * React Cache and Next.js caching utilities
 * Optimizes data fetching and reduces redundant requests
 * Based on Next.js 16 and React 19 best practices
 */

import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { logger } from '@/lib/monitoring/logger'

/**
 * Cache configuration presets
 */
export const CACHE_TAGS = {
  users: 'users',
  profiles: 'profiles',
  messages: 'messages',
  events: 'events',
  matches: 'matches',
} as const

export const CACHE_DURATIONS = {
  short: 60, // 1 minute
  medium: 300, // 5 minutes
  long: 3600, // 1 hour
  day: 86400, // 24 hours
} as const

/**
 * React Cache wrapper for request memoization
 * Deduplicates identical requests within a single render
 * 
 * Usage:
 * const getUser = cachedFn(async (userId: string) => {
 *   return await db.user.findUnique({ where: { id: userId } })
 * })
 */
export function cachedFn<T extends (...args: any[]) => Promise<any>>(fn: T): T {
  return cache(fn) as T
}

/**
 * Next.js unstable_cache wrapper with better DX
 * Caches across requests with configurable revalidation
 * 
 * Usage:
 * const getUserProfile = cacheData(
 *   async (userId: string) => {
 *     return await db.profile.findUnique({ where: { userId } })
 *   },
 *   ['user-profile'],
 *   { revalidate: 300, tags: ['profiles'] }
 * )
 */
export function cacheData<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  keyParts: string[],
  options?: {
    revalidate?: number | false
    tags?: string[]
  }
): T {
  return unstable_cache(fn, keyParts, {
    revalidate: options?.revalidate,
    tags: options?.tags,
  }) as T
}

/**
 * Create a cached database query
 * Combines React Cache (request deduplication) with Next.js cache (persistence)
 */
export function createCachedQuery<T extends (...args: any[]) => Promise<any>>(
  queryFn: T,
  options: {
    keyPrefix: string
    revalidate?: number | false
    tags?: string[]
  }
): T {
  // First layer: React Cache for request deduplication
  const reactCached = cache(queryFn)

  // Second layer: Next.js cache for persistence across requests
  const nextCached = unstable_cache(
    reactCached,
    [options.keyPrefix],
    {
      revalidate: options.revalidate,
      tags: options.tags,
    }
  )

  return nextCached as T
}

/**
 * Cache user profile data
 */
export const getCachedUserProfile = createCachedQuery(
  async (userId: string) => {
    logger.debug('Fetching user profile', { userId })
    // Replace with actual DB query
    // return await db.profile.findUnique({ where: { userId } })
    return null
  },
  {
    keyPrefix: 'user-profile',
    revalidate: CACHE_DURATIONS.medium,
    tags: [CACHE_TAGS.profiles, CACHE_TAGS.users],
  }
)

/**
 * Cache user matches
 */
export const getCachedMatches = createCachedQuery(
  async (userId: string) => {
    logger.debug('Fetching user matches', { userId })
    // Replace with actual DB query
    // return await db.match.findMany({ where: { userId } })
    return []
  },
  {
    keyPrefix: 'user-matches',
    revalidate: CACHE_DURATIONS.short,
    tags: [CACHE_TAGS.matches],
  }
)

/**
 * Cache public profile (can be cached longer)
 */
export const getCachedPublicProfile = createCachedQuery(
  async (username: string) => {
    logger.debug('Fetching public profile', { username })
    // Replace with actual DB query
    return null
  },
  {
    keyPrefix: 'public-profile',
    revalidate: CACHE_DURATIONS.long,
    tags: [CACHE_TAGS.profiles],
  }
)

/**
 * Revalidate cache by tag
 * Call this when data changes
 * 
 * Usage:
 * await revalidateByTag('profiles')
 */
export async function revalidateByTag(tag: string): Promise<void> {
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag(tag, 'revalidate')
    logger.info('Cache revalidated', { tag })
  } catch (error) {
    logger.error('Failed to revalidate cache', error as Error, { tag })
  }
}

/**
 * Revalidate multiple tags
 */
export async function revalidateTags(tags: string[]): Promise<void> {
  await Promise.all(tags.map(revalidateByTag))
}

/**
 * Revalidate cache by path
 */
export async function revalidateByPath(path: string): Promise<void> {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath(path)
    logger.info('Path revalidated', { path })
  } catch (error) {
    logger.error('Failed to revalidate path', error as Error, { path })
  }
}

/**
 * Clear all caches for a user (e.g., on profile update)
 */
export async function clearUserCache(userId: string): Promise<void> {
  await revalidateTags([
    CACHE_TAGS.users,
    CACHE_TAGS.profiles,
    CACHE_TAGS.matches,
  ])
  logger.info('User cache cleared', { userId })
}

/**
 * Cached fetch with automatic retry and error handling
 */
export async function cachedFetch<T>(
  url: string,
  options?: RequestInit & {
    revalidate?: number | false
    tags?: string[]
    retries?: number
  }
): Promise<T> {
  const maxRetries = options?.retries ?? 3
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        next: {
          revalidate: options?.revalidate,
          tags: options?.tags,
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      lastError = error as Error
      logger.warn(`Fetch attempt ${attempt} failed`, {
        url,
        attempt,
        error: lastError.message,
      })

      if (attempt < maxRetries) {
        // Exponential backoff
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000))
      }
    }
  }

  logger.error('Fetch failed after retries', lastError!, { url, maxRetries })
  throw lastError
}

/**
 * Memory cache for frequently accessed data
 * Use sparingly - only for hot data
 */
class MemoryCache<T> {
  private cache = new Map<string, { data: T; expiresAt: number }>()
  private ttl: number

  constructor(ttlSeconds: number = 60) {
    this.ttl = ttlSeconds * 1000
  }

  get(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  set(key: string, data: T): void {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + this.ttl,
    })
  }

  delete(key: string): void {
    this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
  }

  size(): number {
    return this.cache.size
  }
}

// Export memory cache instance for hot data
export const hotCache = new MemoryCache(30) // 30 second TTL
