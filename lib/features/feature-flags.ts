/**
 * Feature Flags System
 * Gradual rollouts and A/B testing for new features
 * Based on industry best practices
 */

import { logger } from '@/lib/monitoring/logger'

export type FeatureName =
  | 'ai_auto_reply'
  | 'ai_conversation_starters'
  | 'ai_sentiment_analysis'
  | 'realtime_typing_indicators'
  | 'realtime_read_receipts'
  | 'advanced_matching'
  | 'voice_messages'
  | 'video_calls'
  | 'premium_features'

export interface FeatureFlag {
  name: FeatureName
  enabled: boolean
  rolloutPercentage?: number // 0-100
  allowlist?: string[] // User IDs always enabled
  blocklist?: string[] // User IDs always disabled
  environments?: ('development' | 'staging' | 'production')[]
}

/**
 * Feature flags configuration
 * In production, load from database or feature flag service
 */
const FEATURE_FLAGS: Record<FeatureName, FeatureFlag> = {
  ai_auto_reply: {
    name: 'ai_auto_reply',
    enabled: true,
    rolloutPercentage: 100,
    environments: ['development', 'staging', 'production'],
  },
  ai_conversation_starters: {
    name: 'ai_conversation_starters',
    enabled: true,
    rolloutPercentage: 100,
    environments: ['development', 'staging', 'production'],
  },
  ai_sentiment_analysis: {
    name: 'ai_sentiment_analysis',
    enabled: true,
    rolloutPercentage: 50, // Beta: 50% rollout
    environments: ['development', 'staging', 'production'],
  },
  realtime_typing_indicators: {
    name: 'realtime_typing_indicators',
    enabled: true,
    rolloutPercentage: 100,
    environments: ['development', 'staging', 'production'],
  },
  realtime_read_receipts: {
    name: 'realtime_read_receipts',
    enabled: true,
    rolloutPercentage: 100,
    environments: ['development', 'staging', 'production'],
  },
  advanced_matching: {
    name: 'advanced_matching',
    enabled: true,
    rolloutPercentage: 30, // Gradual rollout
    environments: ['development', 'staging'],
  },
  voice_messages: {
    name: 'voice_messages',
    enabled: false, // Coming soon
    rolloutPercentage: 0,
    allowlist: [], // Beta testers
    environments: ['development'],
  },
  video_calls: {
    name: 'video_calls',
    enabled: false, // Coming soon
    rolloutPercentage: 0,
    environments: ['development'],
  },
  premium_features: {
    name: 'premium_features',
    enabled: true,
    rolloutPercentage: 100,
    environments: ['development', 'staging', 'production'],
  },
}

/**
 * Check if a feature is enabled for a user
 */
export function isFeatureEnabled(
  featureName: FeatureName,
  userId?: string
): boolean {
  const flag = FEATURE_FLAGS[featureName]
  
  if (!flag) {
    logger.warn('Unknown feature flag', { featureName })
    return false
  }

  // Check if enabled globally
  if (!flag.enabled) {
    return false
  }

  // Check environment
  const currentEnv = (process.env.NODE_ENV || 'development') as
    | 'development'
    | 'staging'
    | 'production'
  
  if (flag.environments && !flag.environments.includes(currentEnv)) {
    return false
  }

  // Check blocklist
  if (userId && flag.blocklist?.includes(userId)) {
    return false
  }

  // Check allowlist (always enabled)
  if (userId && flag.allowlist?.includes(userId)) {
    return true
  }

  // Check rollout percentage
  if (flag.rolloutPercentage !== undefined && userId) {
    const hash = hashUserId(userId)
    const userPercentile = hash % 100
    return userPercentile < flag.rolloutPercentage
  }

  return true
}

/**
 * Get all enabled features for a user
 */
export function getEnabledFeatures(userId?: string): FeatureName[] {
  return Object.keys(FEATURE_FLAGS).filter((name) =>
    isFeatureEnabled(name as FeatureName, userId)
  ) as FeatureName[]
}

/**
 * Check multiple features at once
 */
export function areFeaturesEnabled(
  features: FeatureName[],
  userId?: string
): Record<FeatureName, boolean> {
  const result = {} as Record<FeatureName, boolean>
  
  features.forEach((feature) => {
    result[feature] = isFeatureEnabled(feature, userId)
  })
  
  return result
}

/**
 * Override feature flag (for admin/testing)
 * Only works in development
 */
export function overrideFeatureFlag(
  featureName: FeatureName,
  enabled: boolean
): void {
  if (process.env.NODE_ENV !== 'development') {
    logger.warn('Feature flag override attempted in non-development environment')
    return
  }

  FEATURE_FLAGS[featureName].enabled = enabled
  
  logger.info('Feature flag overridden', { featureName, enabled })
}

/**
 * Hash user ID for consistent rollout
 * Same user always gets same result
 */
function hashUserId(userId: string): number {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    const char = userId.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32-bit integer
  }
  return Math.abs(hash)
}

/**
 * Get feature flag configuration
 */
export function getFeatureFlag(featureName: FeatureName): FeatureFlag | null {
  return FEATURE_FLAGS[featureName] || null
}

/**
 * Get all feature flags
 */
export function getAllFeatureFlags(): Record<FeatureName, FeatureFlag> {
  return { ...FEATURE_FLAGS }
}

/**
 * Track feature usage
 */
export function trackFeatureUsage(
  featureName: FeatureName,
  userId?: string
): void {
  logger.info('Feature used', { featureName, userId })
  
  // In production, send to analytics
  if (typeof window !== 'undefined' && (window as any).va) {
    (window as any).va('event', {
      name: 'feature_usage',
      data: { feature: featureName },
    })
  }
}

/**
 * React hook for feature flags (client-side)
 * 
 * Usage:
 * const hasAIReply = useFeatureFlag('ai_auto_reply', userId)
 */
export function createFeatureFlagHook() {
  // This would be used with React hooks in components
  return {
    isEnabled: isFeatureEnabled,
    getEnabled: getEnabledFeatures,
    track: trackFeatureUsage,
  }
}

/**
 * Experimental features - require explicit opt-in
 */
export const EXPERIMENTAL_FEATURES: FeatureName[] = [
  'voice_messages',
  'video_calls',
]

export function isExperimentalFeature(featureName: FeatureName): boolean {
  return EXPERIMENTAL_FEATURES.includes(featureName)
}

/**
 * Premium features - require subscription
 */
export const PREMIUM_FEATURES: FeatureName[] = [
  'ai_sentiment_analysis',
  'advanced_matching',
  'premium_features',
]

export function isPremiumFeature(featureName: FeatureName): boolean {
  return PREMIUM_FEATURES.includes(featureName)
}
