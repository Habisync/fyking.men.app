'use client'

import { createClient } from '@/lib/supabase/client'

/**
 * Client-side auth functions for forms and client components
 * These work with the client-side Supabase instance
 */

export async function signInClient(email: string, password: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { error: error?.message }
  } catch (error) {
    return { error: 'An unexpected error occurred' }
  }
}

export async function signUpClient(email: string, password: string, fullName?: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })
    return { error: error?.message, success: !error ? 'Account created successfully!' : undefined }
  } catch (error) {
    return { error: 'An unexpected error occurred' }
  }
}

export async function signOutClient() {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()
    return { error: error?.message }
  } catch (error) {
    return { error: 'An unexpected error occurred' }
  }
}

export async function resetPasswordClient(email: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    return { error: error?.message, success: !error ? 'Password reset email sent!' : undefined }
  } catch (error) {
    return { error: 'An unexpected error occurred' }
  }
}

export async function signInWithMagicLinkClient(email: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    return { error: error?.message, success: !error ? 'Magic link sent to your email!' : undefined }
  } catch (error) {
    return { error: 'An unexpected error occurred' }
  }
}
