/**
 * Custom metrics tracking for business and technical KPIs
 * Integrates with Vercel Analytics and custom monitoring
 */

import { logger } from './logger'

export interface MetricData {
  name: string
  value: number
  unit?: string
  tags?: Record<string, string>
  timestamp?: number
}

export interface PerformanceMetric {
  name: string
  duration: number
  metadata?: Record<string, unknown>
}

class MetricsCollector {
  private isDevelopment = process.env.NODE_ENV === 'development'
  private metrics: MetricData[] = []
  private flushInterval = 60000 // 1 minute
  private maxBatchSize = 100

  constructor() {
    if (typeof window !== 'undefined') {
      this.setupWebVitals()
    }

    // Flush metrics periodically in production
    if (!this.isDevelopment) {
      setInterval(() => this.flush(), this.flushInterval)
    }
  }

  /**
   * Record a custom metric
   */
  record(metric: MetricData) {
    const enrichedMetric = {
      ...metric,
      timestamp: metric.timestamp || Date.now(),
      tags: {
        ...metric.tags,
        environment: process.env.NODE_ENV || 'development',
      },
    }

    this.metrics.push(enrichedMetric)

    if (this.isDevelopment) {
      logger.debug('Metric recorded', {
        metric: enrichedMetric,
      })
    }

    // Auto flush if batch is full
    if (this.metrics.length >= this.maxBatchSize) {
      this.flush()
    }
  }

  /**
   * Track performance timing
   */
  trackPerformance(metric: PerformanceMetric) {
    this.record({
      name: `performance.${metric.name}`,
      value: metric.duration,
      unit: 'ms',
      tags: metric.metadata as Record<string, string>,
    })
  }

  /**
   * Track user action
   */
  trackEvent(eventName: string, properties?: Record<string, unknown>) {
    this.record({
      name: `event.${eventName}`,
      value: 1,
      unit: 'count',
      tags: properties as Record<string, string>,
    })

    if (this.isDevelopment) {
      logger.info(`Event: ${eventName}`, properties)
    }
  }

  /**
   * Track API call metrics
   */
  trackApiCall(endpoint: string, duration: number, status: number) {
    this.record({
      name: 'api.call',
      value: duration,
      unit: 'ms',
      tags: {
        endpoint,
        status: status.toString(),
        statusClass: this.getStatusClass(status),
      },
    })
  }

  /**
   * Track database query metrics
   */
  trackDbQuery(query: string, duration: number, success: boolean) {
    this.record({
      name: 'db.query',
      value: duration,
      unit: 'ms',
      tags: {
        query: query.substring(0, 50), // Truncate for privacy
        success: success.toString(),
      },
    })
  }

  /**
   * Track error occurrence
   */
  trackError(error: Error, context?: Record<string, unknown>) {
    this.record({
      name: 'error.occurred',
      value: 1,
      unit: 'count',
      tags: {
        errorName: error.name,
        errorMessage: error.message.substring(0, 100),
        ...context,
      } as Record<string, string>,
    })
  }

  /**
   * Track business metrics
   */
  trackBusinessMetric(metricName: string, value: number, unit?: string) {
    this.record({
      name: `business.${metricName}`,
      value,
      unit,
    })
  }

  /**
   * Setup Core Web Vitals tracking (client-side only)
   */
  private setupWebVitals() {
    if (typeof window === 'undefined') return

    // Import web-vitals dynamically
    import('web-vitals').then(({ onCLS, onFCP, onLCP, onTTFB, onINP }) => {
      onCLS((metric) => this.reportWebVital(metric))
      onFCP((metric) => this.reportWebVital(metric))
      onLCP((metric) => this.reportWebVital(metric))
      onTTFB((metric) => this.reportWebVital(metric))
      onINP((metric) => this.reportWebVital(metric))
    }).catch((err) => {
      logger.error('Failed to load web-vitals', err)
    })
  }

  /**
   * Report Web Vital metric
   */
  private reportWebVital(metric: { name: string; value: number; rating: string; id: string }) {
    this.record({
      name: `webvital.${metric.name}`,
      value: metric.value,
      unit: 'ms',
      tags: {
        id: metric.id,
        rating: metric.rating,
      },
    })

    // Also report to Vercel Analytics if available
    if (typeof window !== 'undefined' && (window as any).va) {
      (window as any).va('event', {
        name: metric.name,
        data: {
          value: metric.value,
          rating: metric.rating,
        },
      })
    }
  }

  /**
   * Get HTTP status class (2xx, 4xx, 5xx)
   */
  private getStatusClass(status: number): string {
    if (status >= 200 && status < 300) return '2xx'
    if (status >= 300 && status < 400) return '3xx'
    if (status >= 400 && status < 500) return '4xx'
    if (status >= 500 && status < 600) return '5xx'
    return 'unknown'
  }

  /**
   * Flush metrics to external service
   */
  private async flush() {
    if (this.metrics.length === 0) return

    const batch = [...this.metrics]
    this.metrics = []

    try {
      // Send to metrics endpoint
      if (!this.isDevelopment) {
        await this.sendMetrics(batch)
      } else {
        logger.debug(`Would flush ${batch.length} metrics`, {
          sample: batch.slice(0, 3),
        })
      }
    } catch (error) {
      logger.error('Failed to flush metrics', error as Error)
      // Re-add metrics to queue for retry
      this.metrics.push(...batch)
    }
  }

  /**
   * Send metrics to external service
   */
  private async sendMetrics(metrics: MetricData[]) {
    // TODO: Integrate with Datadog, New Relic, or custom metrics endpoint
    try {
      // Example:
      // await fetch('/api/metrics', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(metrics),
      // })
    } catch (error) {
      throw error
    }
  }

  /**
   * Utility: Measure async function execution
   */
  async measure<T>(
    name: string,
    fn: () => Promise<T>,
    metadata?: Record<string, unknown>
  ): Promise<T> {
    const start = performance.now()
    
    try {
      const result = await fn()
      const duration = performance.now() - start
      
      this.trackPerformance({ name, duration, metadata })
      
      return result
    } catch (error) {
      const duration = performance.now() - start
      
      this.trackPerformance({
        name: `${name}.error`,
        duration,
        metadata: { ...metadata, error: true },
      })
      
      throw error
    }
  }

  /**
   * Utility: Measure sync function execution
   */
  measureSync<T>(
    name: string,
    fn: () => T,
    metadata?: Record<string, unknown>
  ): T {
    const start = performance.now()
    
    try {
      const result = fn()
      const duration = performance.now() - start
      
      this.trackPerformance({ name, duration, metadata })
      
      return result
    } catch (error) {
      const duration = performance.now() - start
      
      this.trackPerformance({
        name: `${name}.error`,
        duration,
        metadata: { ...metadata, error: true },
      })
      
      throw error
    }
  }
}

// Export singleton instance
export const metrics = new MetricsCollector()

// Export class for testing
export { MetricsCollector }
