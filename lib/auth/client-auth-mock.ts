'use client'

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'
import { User, Session } from '@supabase/supabase-js'

export interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, metadata?: Record<string, unknown>) => Promise<{ error: any }>
  signOut: () => Promise<void>
  signInWithMagicLink: (email: string) => Promise<{ error: any }>
  resetPassword: (email: string) => Promise<{ error: any }>
  updatePassword: (newPassword: string) => Promise<{ error: any }>
  updateProfile: (data: Partial<User["user_metadata"]>) => Promise<{ error: any }>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(false)

  const refreshSession = useCallback(async () => {
    // Mock implementation - no actual session refresh
  }, [])

  useEffect(() => {
    // Mock implementation - set loading to false immediately
    setLoading(false)
  }, [])

  const signIn = useCallback(
    async (email: string, password: string) => {
      // Mock implementation - simulate successful sign in
      console.log('Mock sign in:', email)
      return { error: null }
    },
    []
  )

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      metadata?: Record<string, unknown>
    ) => {
      // Mock implementation - simulate successful sign up
      console.log('Mock sign up:', email, metadata)
      return { error: null }
    },
    []
  )

  const signOut = useCallback(async () => {
    // Mock implementation - simulate sign out
    console.log('Mock sign out')
    setUser(null)
    setSession(null)
  }, [])

  const signInWithMagicLink = useCallback(
    async (email: string) => {
      // Mock implementation - simulate magic link sent
      console.log('Mock magic link:', email)
      return { error: null }
    },
    []
  )

  const resetPassword = useCallback(
    async (email: string) => {
      // Mock implementation - simulate password reset sent
      console.log('Mock password reset:', email)
      return { error: null }
    },
    []
  )

  const updatePassword = useCallback(
    async (newPassword: string) => {
      // Mock implementation - simulate password update
      console.log('Mock password update')
      return { error: null }
    },
    []
  )

  const updateProfile = useCallback(
    async (data: Partial<User["user_metadata"]>) => {
      // Mock implementation - simulate profile update
      console.log('Mock profile update:', data)
      return { error: null }
    },
    []
  )

  const value: AuthContextType = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    signInWithMagicLink,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshSession,
  }

  return React.createElement(
    AuthContext.Provider,
    { value },
    children
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
