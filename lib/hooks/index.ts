// Export all hooks
export { usePasswordStrength } from "./use-password-strength";
export { useUserDiscovery } from "./use-user-discovery";
export { useHorusOracle } from "./use-horus-oracle";
export { useQuantumComputing } from "./use-quantum-computing";
export { usePaginationFiltered } from "./use-pagination-filtered";
export { useVirtualScroll } from "./use-virtual-scroll";
export { useInfiniteScrollVirtual } from "./use-infinite-scroll-virtual";

// Enhanced Supabase-native hooks
export { useChat, type Message, type ChatState, type UseChatOptions } from './use-chat';
export { usePresence, useUsersPresence, useUserOnlineStatus, type PresenceUser, type UsePresenceOptions } from './use-presence';
export { useStories, type Story, type StoriesGroup } from './use-stories';
export { useNotifications, useUnreadNotificationCount, type Notification, type UseNotificationsOptions } from './use-notifications';
export { useProfile, type Profile, type ProfilePhoto, type UserPreferences } from './use-profile';
export { useEvents, type Event, type EventAttendee, type UseEventsOptions } from './use-events';
export { useGifts, type VirtualGift, type SentGift, type UserCredits } from './use-gifts';
export { useIcebreakers, type IcebreakerQuestion, type IcebreakerAnswer } from './use-icebreakers';
export { useProfileVisitors, useProfileViewTracking, type ProfileVisitor } from './use-profile-visitors';

// Re-export types
export type { PasswordStrength } from "./use-password-strength";
export type { DiscoveryUser, DiscoveryFilters, UseUserDiscoveryOptions } from "./use-user-discovery";
export type { OracleInsight, OracleMetrics } from "./use-horus-oracle";
export type { QuantumState, QuantumResult } from "./use-quantum-computing";
export type { PaginationOptions, PaginationResult } from "./use-pagination-filtered";
export type { VirtualScrollOptions, VirtualScrollResult } from "./use-virtual-scroll";
export type { InfiniteScrollOptions, InfiniteScrollResult } from "./use-infinite-scroll-virtual";
