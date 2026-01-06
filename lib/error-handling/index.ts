import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'

// Advanced error handling system
export class HorusError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly metadata?: Record<string, any>

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    metadata?: Record<string, any>
  ) {
    super(message)
    this.name = 'HorusError'
    this.code = code
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.metadata = metadata

    Error.captureStackTrace(this, this.constructor)
  }
}

// Error types
export class ValidationError extends HorusError {
  constructor(message: string, metadata?: Record<string, any>) {
    super(message, 'VALIDATION_ERROR', 400, true, metadata)
    this.name = 'ValidationError'
  }
}

export class AuthenticationError extends HorusError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTHENTICATION_ERROR', 401, true)
    this.name = 'AuthenticationError'
  }
}

export class AuthorizationError extends HorusError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 'AUTHORIZATION_ERROR', 403, true)
    this.name = 'AuthorizationError'
  }
}

export class NotFoundError extends HorusError {
  constructor(resource: string) {
    super(`${resource} not found`, 'NOT_FOUND_ERROR', 404, true)
    this.name = 'NotFoundError'
  }
}

export class ConflictError extends HorusError {
  constructor(message: string) {
    super(message, 'CONFLICT_ERROR', 409, true)
    this.name = 'ConflictError'
  }
}

export class RateLimitError extends HorusError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 'RATE_LIMIT_ERROR', 429, true)
    this.name = 'RateLimitError'
  }
}

// Error response formatter
export function formatErrorResponse(error: unknown): {
  success: false
  error: {
    code: string
    message: string
    details?: any
  }
} {
  if (error instanceof HorusError) {
    return {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.metadata,
      },
    }
  }

  if (error instanceof ZodError) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: error.issues,
      },
    }
  }

  // Generic error handling
  const message = error instanceof Error ? error.message : 'An unexpected error occurred'

  return {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : message,
    },
  }
}

// Error logging and monitoring
export class ErrorMonitor {
  private static errors: ErrorLog[] = []

  static log(error: unknown, context?: Record<string, any>) {
    const errorLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
      } : String(error),
      context,
      environment: process.env.NODE_ENV || 'development',
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
    }

    this.errors.push(errorLog)

    // Log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.error('Error logged:', errorLog)
    }

    // Send to monitoring service in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToMonitoring(errorLog)
    }

    // Keep only last 1000 errors in memory
    if (this.errors.length > 1000) {
      this.errors = this.errors.slice(-1000)
    }
  }

  private static async sendToMonitoring(errorLog: ErrorLog) {
    try {
      // Send to external monitoring service
      // This would integrate with services like Sentry, LogRocket, etc.
      console.log('Sending error to monitoring:', errorLog)
    } catch (error) {
      console.error('Failed to send error to monitoring:', error)
    }
  }

  static getRecentErrors(limit: number = 100) {
    return this.errors.slice(-limit)
  }

  static getErrorStats() {
    const now = new Date()
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const recentErrors = this.errors.filter(error =>
      new Date(error.timestamp) > last24h
    )

    const errorCounts: Record<string, number> = {}
    recentErrors.forEach(error => {
      const errorType = (error.error as any)?.name || 'Unknown'
      errorCounts[errorType] = (errorCounts[errorType] || 0) + 1
    })

    return {
      total: recentErrors.length,
      byType: errorCounts,
      mostCommon: Object.entries(errorCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5),
    }
  }
}

// API error handler middleware
export function withErrorHandler(handler: Function) {
  return async (request: NextRequest, context?: any) => {
    try {
      return await handler(request, context)
    } catch (error) {
      ErrorMonitor.log(error, {
        url: request.url,
        method: request.method,
        headers: Object.fromEntries(request.headers.entries()),
      })

      const errorResponse = formatErrorResponse(error)

      return NextResponse.json(errorResponse, {
        status: error instanceof HorusError ? error.statusCode : 500,
      })
    }
  }
}

// Client-side error boundary hook
export function useErrorBoundary() {
  return {
    captureError: (error: unknown, context?: Record<string, any>) => {
      ErrorMonitor.log(error, {
        ...context,
        source: 'client',
      })
    },
  }
}

// Validation helpers
export function validateRequired(value: any, fieldName: string) {
  if (value === null || value === undefined || value === '') {
    throw new ValidationError(`${fieldName} is required`)
  }
}

export function validateEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    throw new ValidationError('Invalid email format')
  }
}

export function validateLength(value: string, min: number, max: number, fieldName: string) {
  if (value.length < min) {
    throw new ValidationError(`${fieldName} must be at least ${min} characters`)
  }
  if (value.length > max) {
    throw new ValidationError(`${fieldName} must not exceed ${max} characters`)
  }
}

// Type definitions
export interface ErrorLog {
  timestamp: string
  error: any
  context?: Record<string, any>
  environment: string
  userAgent?: string
  url?: string
}