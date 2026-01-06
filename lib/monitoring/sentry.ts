/**
 * Sentry configuration for error tracking and performance monitoring
 * Based on official Sentry Next.js documentation
 */

import * as Sentry from '@sentry/nextjs'

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN

export function initSentry() {
  if (!SENTRY_DSN) {
    console.warn('Sentry DSN not configured - error tracking disabled')
    return
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    
    // Environment
    environment: process.env.NODE_ENV || 'development',
    
    // Release tracking for better error grouping
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA || 'development',
    
    // Performance Monitoring
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Don't send errors in development  
    enabled: process.env.NODE_ENV === 'production',
    
    // Ignore common errors that aren't actionable
    ignoreErrors: [
      // Browser extensions
      'top.GLOBALS',
      'chrome-extension://',
      'safari-extension://',
      
      // Network errors
      'NetworkError',
      'Network request failed',
      
      // Cancelled requests
      'AbortError',
      'The user aborted a request',
      
      // ResizeObserver loop errors (benign)
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
    ],
    
    // Before sending, scrub sensitive data
    beforeSend(event: any, hint?: any) {
      // Remove sensitive data
      if (event.request) {
        delete event.request.cookies
        
        // Scrub authorization headers
        if (event.request.headers) {
          delete event.request.headers['Authorization']
          delete event.request.headers['Cookie']
        }
      }
      
      // Remove query strings that might contain tokens
      if (event.request?.url) {
        try {
          const url = new URL(event.request.url)
          url.search = ''
          event.request.url = url.toString()
        } catch (e) {
          // Invalid URL, leave as is
        }
      }
      
      return event
    },
    
    // Add user context (without PII)
    beforeBreadcrumb(breadcrumb: any, hint?: any) {
      // Don't track console logs in production
      if (breadcrumb.category === 'console') {
        return null
      }
      
      return breadcrumb
    },
  })
}

/**
 * Set user context for error tracking
 * Call this after authentication
 */
export function setSentryUser(userId: string, email?: string) {
  Sentry.setUser({
    id: userId,
    email, // Optional - consider privacy implications
  })
}

/**
 * Clear user context on logout
 */
export function clearSentryUser() {
  Sentry.setUser(null)
}

/**
 * Capture exception manually
 */
export function captureException(error: Error, context?: Record<string, unknown>) {
  Sentry.captureException(error, {
    contexts: {
      custom: context,
    },
  })
}

/**
 * Capture message manually
 */
export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info') {
  Sentry.captureMessage(message, level)
}

/**
 * Add breadcrumb for tracking user actions
 */
export function addBreadcrumb(message: string, data?: Record<string, unknown>) {
  Sentry.addBreadcrumb({
    message,
    data,
    level: 'info',
    timestamp: Date.now() / 1000,
  })
}

/**
 * Create transaction for performance monitoring
 */
export function startTransaction(name: string, op: string) {
  return Sentry.startSpan({ name, op }, (span: any) => span)
}

/**
 * Wrap async function with Sentry transaction
 */
export async function withSentryTransaction<T>(
  name: string,
  op: string,
  fn: () => Promise<T>
): Promise<T> {
  return Sentry.startSpan({ name, op }, async () => {
    try {
      const result = await fn()
      return result
    } catch (error) {
      captureException(error as Error)
      throw error
    }
  })
}

export { Sentry }
