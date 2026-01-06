'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { HorusAnalytics } from '@/lib/horus-analytics'

interface UserProfile {
  id: string
  email: string
  full_name?: string
  bio?: string
  avatar_url?: string
  location?: string
  date_of_birth?: string
  gender?: string
  seeking?: string
  interests?: string[]
  occupation?: string
  education?: string
  height?: number
  smoking?: string
  drinking?: string
  religion?: string
  political_views?: string
  created_at: string
  updated_at: string
  onboarding_completed: boolean
  is_verified: boolean
  last_active: string
}

interface UseUserReturn {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
  signOut: () => Promise<void>
}

export function useUser(): UseUserReturn {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const fetchUserData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Get auth user
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()

      if (authError) {
        throw new Error(`Authentication error: ${authError.message}`)
      }

      if (!authUser) {
        setUser(null)
        setProfile(null)
        return
      }

      setUser(authUser)

      // Get user profile
      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Profile fetch error:', profileError)
        // Don't throw error for missing profile, user might not have completed onboarding
      }

      if (userProfile) {
        setProfile(userProfile)
      }

      // Track user activity
      HorusAnalytics.trackUserJourney(authUser.id, 'dashboard_visit')

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch user data'
      setError(message)
      console.error('useUser error:', err)
    } finally {
      setLoading(false)
    }
  }

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) throw new Error('No authenticated user')

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select()
        .single()

      if (error) throw error

      setProfile(data)
      HorusAnalytics.trackUserJourney(user.id, 'profile_updated', updates)

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update profile'
      setError(message)
      throw new Error(message)
    }
  }

  const signOut = async () => {
    try {
      HorusAnalytics.trackUserJourney(user?.id || 'unknown', 'sign_out')
      await supabase.auth.signOut()
      setUser(null)
      setProfile(null)
      router.push('/auth/login')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign out'
      setError(message)
      throw new Error(message)
    }
  }

  useEffect(() => {
    fetchUserData()

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user)
          await fetchUserData()
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
          setProfile(null)
          setError(null)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return {
    user,
    profile,
    loading,
    error,
    refetch: fetchUserData,
    updateProfile,
    signOut,
  }
}