import { unstable_cache } from 'next/cache'
import { headers } from 'next/headers'
import { NextRequest } from 'next/server'

// Next.js 16: Revolutionary caching and optimization utilities

// Cache wrapper for database queries
export function cachedQuery<T>(
  key: string,
  queryFn: () => Promise<T>,
  revalidate: number = 3600
) {
  return unstable_cache(
    async () => queryFn(),
    [key],
    { revalidate, tags: [key] }
  )
}

// Partial Prerendering (PPR) configuration
export const pprConfig = {
  // Static segments that should be pre-rendered
  staticSegments: ['/auth/login', '/auth/sign-up', '/'],
  
  // Dynamic segments with fallback
  dynamicSegments: {
    '/messages/[id]': 'loading',
    '/oracle': 'loading',
    '/protected': 'loading'
  },
  
  // Cache invalidation triggers
  invalidateOn: ['user:update', 'message:new', 'conversation:update']
}

// Advanced image optimization
export const imageOptimization = {
  formats: ['image/webp', 'image/avif', 'image/jpeg'],
  quality: {
    hero: 85,
    thumbnail: 75,
    avatar: 90,
    banner: 80
  },
  sizes: {
    avatar: [32, 64, 128, 256],
    thumbnail: [150, 300, 600],
    banner: [640, 1280, 1920],
    hero: [1080, 1920, 2560]
  }
}

// Bundle optimization configuration
export const bundleOptimization = {
  // Code splitting strategy
  splitChunks: {
    chunks: 'all',
    cacheGroups: {
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: 'vendors',
        chunks: 'all',
      },
      ui: {
        test: /[\\/]components[\\/]ui[\\/]/,
        name: 'ui',
        chunks: 'all',
      },
      auth: {
        test: /[\\/]lib[\\/]auth[\\/]/,
        name: 'auth',
        chunks: 'all',
      }
    }
  },
  
  // Tree shaking optimizations
  treeShaking: {
    modules: true,
    sideEffects: false,
    usedExports: true
  }
}

// Performance monitoring
export class PerformanceMonitor {
  private static metrics: Map<string, number[]> = new Map()
  
  static recordMetric(name: string, value: number) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, [])
    }
    this.metrics.get(name)!.push(value)
  }
  
  static getAverageMetric(name: string): number {
    const values = this.metrics.get(name) || []
    return values.reduce((a, b) => a + b, 0) / values.length
  }
  
  static getMetrics() {
    const result: Record<string, { avg: number; min: number; max: number; count: number }> = {}
    
    for (const [name, values] of this.metrics.entries()) {
      result[name] = {
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        count: values.length
      }
    }
    
    return result
  }
}

// Request context utilities
export async function getRequestContext(req?: NextRequest) {
  const headersList = req ? req.headers : await headers()
  
  return {
    ip: headersList.get('x-forwarded-for')?.split(',')[0] || 'unknown',
    userAgent: headersList.get('user-agent') || 'unknown',
    referer: headersList.get('referer') || 'unknown',
    country: headersList.get('x-vercel-ip-country') || 'unknown',
    city: headersList.get('x-vercel-ip-city') || 'unknown',
    device: {
      isMobile: /Mobile|Android|iPhone|iPad/.test(headersList.get('user-agent') || ''),
      isTablet: /iPad|Tablet/.test(headersList.get('user-agent') || ''),
      isDesktop: !/Mobile|Android|iPhone|iPad|Tablet/.test(headersList.get('user-agent') || '')
    }
  }
}

// Cache invalidation utilities
export async function invalidateCache(tags: string[]) {
  // In production, this would integrate with your cache provider
  const revalidatePromises = tags.map(tag => 
    fetch(`/api/revalidate?tag=${tag}`, { method: 'POST' })
  )
  
  await Promise.allSettled(revalidatePromises)
}

// SEO utilities
export function generateStructuredData(type: string, data: any) {
  const baseStructure = {
    '@context': 'https://schema.org',
    '@type': type,
    ...data
  }
  
  return JSON.stringify(baseStructure)
}

// Error boundary utilities
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message)
    this.name = 'AppError'
  }
}

// Rate limiting with Redis simulation
export class RateLimiter {
  private static requests: Map<string, number[]> = new Map()
  
  static async checkLimit(
    key: string,
    limit: number,
    window: number
  ): Promise<{ allowed: boolean; remaining: number }> {
    const now = Date.now()
    const requests = this.requests.get(key) || []
    const validRequests = requests.filter(timestamp => now - timestamp < window)
    
    if (validRequests.length >= limit) {
      return { allowed: false, remaining: 0 }
    }
    
    validRequests.push(now)
    this.requests.set(key, validRequests)
    
    return { allowed: true, remaining: limit - validRequests.length }
  }
}

// Logging utilities
export class Logger {
  static info(message: string, meta?: any) {
    console.log(JSON.stringify({
      level: 'info',
      message,
      meta,
      timestamp: new Date().toISOString()
    }))
  }
  
  static error(message: string, error?: any, meta?: any) {
    console.error(JSON.stringify({
      level: 'error',
      message,
      error: error?.stack || error,
      meta,
      timestamp: new Date().toISOString()
    }))
  }
  
  static warn(message: string, meta?: any) {
    console.warn(JSON.stringify({
      level: 'warn',
      message,
      meta,
      timestamp: new Date().toISOString()
    }))
  }
}
