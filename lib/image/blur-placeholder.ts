/**
 * Dynamic blur placeholder generation for images
 * Improves perceived performance and UX
 * Based on Next.js and Vercel best practices
 */

import { logger } from '@/lib/monitoring/logger'

export interface BlurPlaceholder {
  src: string
  blurDataURL: string
  width: number
  height: number
}

/**
 * Generate blur placeholder from image URL
 * Uses plaiceholder for optimal blur generation
 * 
 * Usage:
 * const { blurDataURL } = await getBlurPlaceholder('/images/hero.jpg')
 * <Image src="/images/hero.jpg" placeholder="blur" blurDataURL={blurDataURL} />
 */
export async function getBlurPlaceholder(
  src: string,
  size: number = 10
): Promise<BlurPlaceholder> {
  try {
    // Dynamic import of plaiceholder (graceful degradation)
    const { getPlaiceholder } = await import('plaiceholder').catch(() => ({ getPlaiceholder: null }))
    
    if (!getPlaiceholder) {
      logger.warn('plaiceholder not available, using fallback', { src })
      return {
        src,
        blurDataURL: generateGradientPlaceholder(),
        width: 1,
        height: 1,
      }
    }

    // For remote images, fetch the image first
    let buffer: Buffer
    
    if (src.startsWith('http')) {
      const response = await fetch(src)
      const arrayBuffer = await response.arrayBuffer()
      buffer = Buffer.from(arrayBuffer)
    } else {
      // For local images, read from file system
      const fs = await import('fs/promises')
      const path = await import('path')
      const publicPath = path.join(process.cwd(), 'public', src)
      buffer = await fs.readFile(publicPath)
    }

    const { base64, metadata } = await getPlaiceholder(buffer, { size })

    return {
      src,
      blurDataURL: base64,
      width: metadata.width,
      height: metadata.height,
    }
  } catch (error) {
    logger.error('Failed to generate blur placeholder', error as Error, { src })
    
    // Return fallback blur placeholder
    return {
      src,
      blurDataURL: generateSolidColorPlaceholder('#E5E7EB'),
      width: 1,
      height: 1,
    }
  }
}

/**
 * Generate multiple blur placeholders in parallel
 */
export async function getBlurPlaceholders(
  sources: string[],
  size?: number
): Promise<Map<string, BlurPlaceholder>> {
  const results = await Promise.allSettled(
    sources.map(src => getBlurPlaceholder(src, size))
  )

  const placeholders = new Map<string, BlurPlaceholder>()

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      placeholders.set(sources[index], result.value)
    } else {
      logger.warn('Failed to generate placeholder', {
        src: sources[index],
        error: result.reason,
      })
    }
  })

  return placeholders
}

/**
 * Generate solid color blur placeholder
 * Useful for fallbacks or solid backgrounds
 */
export function generateSolidColorPlaceholder(color: string = '#E5E7EB'): string {
  // Convert hex to RGB
  const hex = color.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)

  // Create a 1x1 pixel data URL
  const svg = `
    <svg width="1" height="1" xmlns="http://www.w3.org/2000/svg">
      <rect width="1" height="1" fill="rgb(${r},${g},${b})" />
    </svg>
  `.trim()

  const base64 = Buffer.from(svg).toString('base64')
  return `data:image/svg+xml;base64,${base64}`
}

/**
 * Generate gradient blur placeholder
 * Creates a smooth gradient for a more premium look
 */
export function generateGradientPlaceholder(
  colorStart: string = '#E5E7EB',
  colorEnd: string = '#F3F4F6'
): string {
  const svg = `
    <svg width="1" height="1" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${colorStart};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colorEnd};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="1" height="1" fill="url(#grad)" />
    </svg>
  `.trim()

  const base64 = Buffer.from(svg).toString('base64')
  return `data:image/svg+xml;base64,${base64}`
}

/**
 * Cache blur placeholders to avoid regeneration
 * Useful for frequently used images
 */
const placeholderCache = new Map<string, BlurPlaceholder>()

export async function getCachedBlurPlaceholder(
  src: string,
  size?: number
): Promise<BlurPlaceholder> {
  const cacheKey = `${src}-${size || 10}`
  
  if (placeholderCache.has(cacheKey)) {
    return placeholderCache.get(cacheKey)!
  }

  const placeholder = await getBlurPlaceholder(src, size)
  placeholderCache.set(cacheKey, placeholder)
  
  return placeholder
}

/**
 * Optimize image for web
 * Returns optimized dimensions maintaining aspect ratio
 */
export function getOptimizedDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number = 1920,
  maxHeight: number = 1080
): { width: number; height: number } {
  let width = originalWidth
  let height = originalHeight

  // Scale down if too large
  if (width > maxWidth) {
    const ratio = maxWidth / width
    width = maxWidth
    height = Math.round(height * ratio)
  }

  if (height > maxHeight) {
    const ratio = maxHeight / height
    height = maxHeight
    width = Math.round(width * ratio)
  }

  return { width, height }
}

/**
 * Get responsive image sizes
 * Returns Next.js sizes attribute value
 */
export function getResponsiveSizes(
  sizes?: {
    mobile?: string
    tablet?: string
    desktop?: string
  }
): string {
  return [
    sizes?.mobile ? `(max-width: 768px) ${sizes.mobile}` : '(max-width: 768px) 100vw',
    sizes?.tablet ? `(max-width: 1024px) ${sizes.tablet}` : '(max-width: 1024px) 50vw',
    sizes?.desktop || '33vw',
  ].join(', ')
}

/**
 * Preload critical images
 * Use in page/layout to preload above-the-fold images
 */
export function preloadImage(src: string, as: 'image' | 'fetch' = 'image'): void {
  if (typeof document !== 'undefined') {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = as
    link.href = src
    document.head.appendChild(link)
  }
}

/**
 * Generate srcset for responsive images
 */
export function generateSrcSet(
  src: string,
  widths: number[] = [640, 768, 1024, 1280, 1536]
): string {
  return widths
    .map(width => {
      // Assuming you're using a CDN or image optimization service
      const optimizedSrc = `${src}?w=${width}&q=75`
      return `${optimizedSrc} ${width}w`
    })
    .join(', ')
}
