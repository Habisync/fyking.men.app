/**
 * Production-grade structured logger
 * Based on Vercel and Next.js best practices
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export interface LogContext {
  [key: string]: unknown
  userId?: string
  requestId?: string
  path?: string
  method?: string
  duration?: number
}

export interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  context?: LogContext
  error?: {
    name: string
    message: string
    stack?: string
  }
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development'
  private logLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info'

  private levelPriority: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
    fatal: 4,
  }

  private shouldLog(level: LogLevel): boolean {
    return this.levelPriority[level] >= this.levelPriority[this.logLevel]
  }

  private formatLog(entry: LogEntry): string {
    if (this.isDevelopment) {
      // Pretty print for development
      const { level, message, context, error } = entry
      let log = `[${level.toUpperCase()}] ${message}`
      
      if (context && Object.keys(context).length > 0) {
        log += `\n  Context: ${JSON.stringify(context, null, 2)}`
      }
      
      if (error) {
        log += `\n  Error: ${error.message}`
        if (error.stack) {
          log += `\n  Stack: ${error.stack}`
        }
      }
      
      return log
    }

    // JSON for production (easier to parse and index)
    return JSON.stringify(entry)
  }

  private write(level: LogLevel, message: string, context?: LogContext, error?: Error) {
    if (!this.shouldLog(level)) return

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context,
    }

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      }
    }

    const formatted = this.formatLog(entry)

    // Use appropriate console method
    switch (level) {
      case 'debug':
        console.debug(formatted)
        break
      case 'info':
        console.info(formatted)
        break
      case 'warn':
        console.warn(formatted)
        break
      case 'error':
      case 'fatal':
        console.error(formatted)
        break
    }

    // In production, also send to external logging service
    if (!this.isDevelopment && level === 'error' || level === 'fatal') {
      this.sendToExternalService(entry)
    }
  }

  private async sendToExternalService(entry: LogEntry) {
    // TODO: Integrate with Sentry, Datadog, or other logging service
    // This prevents blocking the main thread
    try {
      // Example: await fetch('/api/logs', { method: 'POST', body: JSON.stringify(entry) })
    } catch (err) {
      // Silently fail - don't want logging to crash the app
      console.error('Failed to send log to external service:', err)
    }
  }

  debug(message: string, context?: LogContext) {
    this.write('debug', message, context)
  }

  info(message: string, context?: LogContext) {
    this.write('info', message, context)
  }

  warn(message: string, context?: LogContext) {
    this.write('warn', message, context)
  }

  error(message: string, errorOrContext?: Error | LogContext, context?: LogContext) {
    if (errorOrContext instanceof Error) {
      this.write('error', message, context, errorOrContext)
    } else {
      this.write('error', message, errorOrContext)
    }
  }

  fatal(message: string, errorOrContext?: Error | LogContext, context?: LogContext) {
    if (errorOrContext instanceof Error) {
      this.write('fatal', message, context, errorOrContext)
    } else {
      this.write('fatal', message, errorOrContext)
    }
  }

  // Utility method for timing operations
  async time<T>(
    operation: string,
    fn: () => Promise<T>,
    context?: LogContext
  ): Promise<T> {
    const start = Date.now()
    this.debug(`Starting: ${operation}`, context)

    try {
      const result = await fn()
      const duration = Date.now() - start
      
      this.info(`Completed: ${operation}`, {
        ...context,
        duration,
      })
      
      return result
    } catch (error) {
      const duration = Date.now() - start
      
      this.error(
        `Failed: ${operation}`,
        error as Error,
        {
          ...context,
          duration,
        }
      )
      
      throw error
    }
  }
}

// Export singleton instance
export const logger = new Logger()

// Export for testing or custom instances
export { Logger }
