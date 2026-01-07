// Centralized component exports for optimal reusability

// UI Components (shadcn/ui)
export * from './ui/alert'
export * from './ui/avatar'
export * from './ui/badge'
export * from './ui/button'
export * from './ui/card'
export * from './ui/dialog'
export * from './ui/dropdown-menu'
export * from './ui/icons'
export * from './ui/input'
export * from './ui/label'
export * from './ui/progress'
export * from './ui/separator'
export * from './ui/skeleton'
export * from './ui/tabs'
export * from './ui/toast'

// Theme Components
export { ThemeProvider } from './theme-provider'

// Auth Components (Unified)
export { UnifiedAuth } from './unified-auth'
export { LogoutButton } from './logout-button'

// Utility Components
export { LoadingSkeleton, LoadingScreen } from './loading-screen'
export { ClientAuthProvider } from './client-auth-provider'
export { ErrorBoundary } from './error-boundary'

// Chat Components
export { ChatWindow } from './chat/ChatWindow'
export { ConversationList } from './chat/ConversationList'

// Stories Components  
export { StoryViewer } from './stories/StoryViewer'
export { StoriesBar } from './stories/StoriesBar'

// Profile Components
export { ProfileCard } from './profile/ProfileCard'
export type { ProfileData } from './profile/ProfileCard'
export { PhotoUploader } from './profile/PhotoUploader'

// Discovery Components
export { SwipeCards } from './discovery/SwipeCards'

// Notification Components
export { NotificationBell } from './notifications/NotificationBell'

// Gift Components
export { GiftModal } from './gifts/GiftModal'

// Event Components
export { EventCard } from './events/EventCard'

// Icebreaker Components
export { IcebreakerPrompts } from './icebreakers/IcebreakerPrompts'

// Dashboard Components - imported from local folder

// Analytics Provider
export { AnalyticsProvider } from './analytics-provider'
export { AuthProviderWrapper } from './auth-provider-wrapper'