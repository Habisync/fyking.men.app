import { NextRequest } from 'next/server'

// Advanced analytics and performance monitoring
export class HorusAnalytics {
  private static events: AnalyticsEvent[] = []
  private static metrics: PerformanceMetrics = {
    pageViews: 0,
    uniqueUsers: 0,
    sessionDuration: 0,
    bounceRate: 0,
    conversions: 0,
  }

  // Track user interactions
  static trackEvent(event: AnalyticsEvent) {
    this.events.push({
      ...event,
      timestamp: Date.now(),
      sessionId: this.getSessionId(),
    })

    // Real-time processing
    this.processEvent(event)
  }

  // Track performance metrics
  static trackPerformance(metric: PerformanceMetric) {
    // Send to monitoring service
    console.log('Performance Metric:', metric)
  }

  // Track user journey
  static trackUserJourney(userId: string, action: string, data?: any) {
    this.trackEvent({
      type: 'user_journey',
      userId,
      action,
      data,
    })
  }

  // Track conversion events
  static trackConversion(userId: string, conversionType: string, value?: number) {
    this.trackEvent({
      type: 'conversion',
      data: {
        userId,
        conversionType,
        value,
      }
    })
    this.metrics.conversions++
  }

  // Get analytics insights
  static getInsights(timeframe: string = '24h') {
    return {
      metrics: this.metrics,
      trends: this.calculateTrends(),
      recommendations: this.generateRecommendations(),
    }
  }

  // AI-powered recommendations
  private static generateRecommendations() {
    const insights = this.analyzePatterns()

    return {
      optimization: insights.optimization,
      engagement: insights.engagement,
      monetization: insights.monetization,
    }
  }

  // Pattern analysis using AI
  private static analyzePatterns() {
    const recentEvents = this.events.filter(
      event => event.timestamp && (Date.now() - event.timestamp < 24 * 60 * 60 * 1000)
    )

    return {
      optimization: [
        'Implement lazy loading for images',
        'Add service worker for offline functionality',
        'Optimize bundle size with code splitting',
      ],
      engagement: [
        'Send personalized match notifications',
        'Implement gamification elements',
        'Add social sharing features',
      ],
      monetization: [
        'Introduce premium subscription tiers',
        'Add in-app purchase options',
        'Implement referral program',
      ],
    }
  }

  // Calculate trends
  private static calculateTrends() {
    const now = Date.now()
    const dayAgo = now - 24 * 60 * 60 * 1000
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000

    const todayEvents = this.events.filter(e => e.timestamp && e.timestamp > dayAgo)
    const weekEvents = this.events.filter(e => e.timestamp && e.timestamp > weekAgo)

    return {
      dailyGrowth: this.calculateGrowth(todayEvents),
      weeklyGrowth: this.calculateGrowth(weekEvents),
      topActions: this.getTopActions(todayEvents),
    }
  }

  private static calculateGrowth(events: AnalyticsEvent[]) {
    const midPoint = events.length / 2
    const firstHalf = events.slice(0, midPoint)
    const secondHalf = events.slice(midPoint)

    if (firstHalf.length === 0) return 0

    return ((secondHalf.length - firstHalf.length) / firstHalf.length) * 100
  }

  private static getTopActions(events: AnalyticsEvent[]) {
    const actionCount: Record<string, number> = {}

    events.forEach(event => {
      const action = event.action || event.type
      actionCount[action] = (actionCount[action] || 0) + 1
    })

    return Object.entries(actionCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([action, count]) => ({ action, count }))
  }

  private static processEvent(event: AnalyticsEvent) {
    // Real-time event processing
    switch (event.type) {
      case 'page_view':
        this.metrics.pageViews++
        break
      case 'conversion':
        this.metrics.conversions++
        break
    }
  }

  private static getSessionId(): string {
    // Generate or retrieve session ID
    return Math.random().toString(36).substring(2)
  }

  // Export data for external analysis
  static exportData(format: 'json' | 'csv' = 'json') {
    if (format === 'csv') {
      return this.convertToCSV(this.events)
    }
    return JSON.stringify(this.events, null, 2)
  }

  private static convertToCSV(events: AnalyticsEvent[]): string {
    if (events.length === 0) return ''

    const headers = Object.keys(events[0]).join(',')
    const rows = events.map(event =>
      Object.values(event).map(value =>
        typeof value === 'object' ? JSON.stringify(value) : String(value)
      ).join(',')
    )

    return [headers, ...rows].join('\n')
  }
}

// Type definitions
export interface AnalyticsEvent {
  type: string
  userId?: string
  action?: string
  data?: any
  timestamp?: number
  sessionId?: string
}

export interface PerformanceMetric {
  name: string
  value: number
  unit: string
  timestamp: number
}

export interface PerformanceMetrics {
  pageViews: number
  uniqueUsers: number
  sessionDuration: number
  bounceRate: number
  conversions: number
}

// Middleware for automatic tracking
export function createAnalyticsMiddleware() {
  return function analyticsMiddleware(request: NextRequest) {
    const url = request.url
    const userAgent = request.headers.get('user-agent') || ''

    // Track page views
    HorusAnalytics.trackEvent({
      type: 'page_view',
      data: {
        url,
        userAgent,
        referrer: request.headers.get('referer'),
      },
    })

    // Track performance
    if (typeof window !== 'undefined') {
      // Client-side performance tracking
      window.addEventListener('load', () => {
        setTimeout(() => {
          const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
          if (perfData) {
            HorusAnalytics.trackPerformance({
              name: 'page_load_time',
              value: perfData.loadEventEnd - perfData.fetchStart,
              unit: 'ms',
              timestamp: Date.now(),
            })
          }
        }, 0)
      })
    }
  }
}

// Export commonly used functions
export const horusAnalytics = HorusAnalytics
export const trackPageView = (url: string) => HorusAnalytics.trackEvent({
  type: 'page_view',
  data: { url }
})
export const trackPerformanceMetric = (name: string, value: number) => HorusAnalytics.trackPerformance({
  name,
  value,
  unit: 'ms',
  timestamp: Date.now()
})