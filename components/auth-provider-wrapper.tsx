'use client'

import { ReactNode } from "react"

interface AuthProviderWrapperProps {
  children: ReactNode
}

export function AuthProviderWrapper({ children }: AuthProviderWrapperProps) {
  // No provider needed for Supabase - it uses cookies
  return <>{children}</>
}
