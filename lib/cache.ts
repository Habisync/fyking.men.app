import { unstable_cache } from 'next/cache'

// Cache configuration
export const CACHE_TAGS = {
  USER_PROFILE: 'user-profile',
  MATCHES: 'matches',
  MESSAGES: 'messages',
  CONVERSATIONS: 'conversations',
  ANALYTICS: 'analytics',
  DISCOVER: 'discover',
} as const

export type CacheTag = typeof CACHE_TAGS[keyof typeof CACHE_TAGS]

// Advanced caching utilities
export class CacheManager {
  // Cache user profiles for 5 minutes
  static getUserProfile = unstable_cache(
    async (userId: string) => {
      // This would fetch from database
      return { id: userId, name: 'User' }
    },
    ['user-profile'],
    {
      revalidate: 300, // 5 minutes
      tags: [CACHE_TAGS.USER_PROFILE],
    }
  )

  // Cache potential matches for 10 minutes
  static getPotentialMatches = unstable_cache(
    async (userId: string, limit = 20) => {
      // This would fetch from database
      return []
    },
    ['potential-matches'],
    {
      revalidate: 600, // 10 minutes
      tags: [CACHE_TAGS.DISCOVER],
    }
  )

  // Cache conversations for 1 minute
  static getConversations = unstable_cache(
    async (userId: string) => {
      // This would fetch from database
      return []
    },
    ['user-conversations'],
    {
      revalidate: 60, // 1 minute
      tags: [CACHE_TAGS.CONVERSATIONS],
    }
  )

  // Cache analytics data for 30 minutes
  static getAnalytics = unstable_cache(
    async (userId: string, timeframe: string) => {
      // This would fetch analytics data
      return {}
    },
    ['user-analytics'],
    {
      revalidate: 1800, // 30 minutes
      tags: [CACHE_TAGS.ANALYTICS],
    }
  )
}

// Cache invalidation helpers
export const invalidateCache = {
  userProfile: (userId: string) => {
    // Invalidate user profile cache
  },
  matches: (userId: string) => {
    // Invalidate matches cache
  },
  conversations: (userId: string) => {
    // Invalidate conversations cache
  },
  all: () => {
    // Invalidate all caches
  },
}

// Redis-like cache for server-side data
export class MemoryCache {
  private static cache = new Map<string, { data: any; expiry: number }>()

  static set(key: string, data: any, ttlSeconds = 300) {
    const expiry = Date.now() + (ttlSeconds * 1000)
    this.cache.set(key, { data, expiry })
  }

  static get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    if (Date.now() > entry.expiry) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  static delete(key: string) {
    this.cache.delete(key)
  }

  static clear() {
    this.cache.clear()
  }

  // Clean up expired entries
  static cleanup() {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiry) {
        this.cache.delete(key)
      }
    }
  }
}

// Auto cleanup every 5 minutes
if (typeof globalThis !== 'undefined') {
  setInterval(() => MemoryCache.cleanup(), 300000)
}