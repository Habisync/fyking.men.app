import 'server-only'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/database'

/**
 * Server-side authentication utilities
 * These functions can only be used in Server Components or Route Handlers
 */

export async function createServerSupabaseClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The setAll method was called from a Server Component.
            // This can be ignored if you have proxy refreshing
            // user sessions.
          }
        },
      },
    }
  )
}

/**
 * Get the current authenticated user from the server
 * This function must be called in a Server Component or Route Handler
 */
export async function getServerUser() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error) {
      console.error('Error getting server user:', error)
      return null
    }

    return user
  } catch (error) {
    console.error('Server auth error:', error)
    return null
  }
}

/**
 * Verify that a user is authenticated and return their session
 * Throws an error if user is not authenticated
 */
export async function requireAuth() {
  const user = await getServerUser()
  
  if (!user) {
    throw new Error('Authentication required')
  }
  
  return user
}

/**
 * Get user profile data from the database
 * This function combines auth verification with profile fetching
 */
export async function getUserProfile() {
  const user = await requireAuth()
  
  try {
    const supabase = await createServerSupabaseClient()
    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error('Error fetching user profile:', error)
      return null
    }

    return profile
  } catch (error) {
    console.error('Profile fetch error:', error)
    return null
  }
}

/**
 * Server-side session verification for middleware and route protection
 */
export async function verifySession() {
  const user = await getServerUser()
  
  if (!user) {
    return null
  }

  return {
    user,
    isAuthenticated: true
  }
}

/**
 * Check if user has specific role/permission
 * Based on subscription tier for this application
 */
export async function hasRole(role: string): Promise<boolean> {
  const profile = await getUserProfile()
  
  if (!profile) {
    return false
  }

  // Map subscription tiers to roles
  const tierRoles = {
    'FREE': 'user',
    'PREMIUM': 'premium', 
    'VIP': 'vip'
  }

  const userRole = tierRoles[profile.subscription_tier] || 'user'
  
  return userRole === role || 
         (role === 'premium' && ['PREMIUM', 'VIP'].includes(profile.subscription_tier)) ||
         (role === 'user' && ['FREE', 'PREMIUM', 'VIP'].includes(profile.subscription_tier))
}

/**
 * Server-side sign out utility
 * Useful for Server Actions and Route Handlers
 */
export async function serverSignOut() {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signOut()
  
  if (error) {
    console.error('Server sign out error:', error)
    return { success: false, error }
  }
  
  return { success: true }
}
