// Server-side auth utilities - ONLY for Server Components and Route Handlers
export {
  createServerSupabaseClient,
  getServerUser,
  requireAuth,
  getUserProfile,
  verifySession,
  hasRole,
  serverSignOut
} from './auth/server-auth'
