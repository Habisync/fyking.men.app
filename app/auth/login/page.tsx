import { Suspense } from 'react'
import { Metadata } from 'next'
import { UnifiedAuth } from '@/components/unified-auth'

export const metadata: Metadata = {
  title: 'Sign In - Find Your King',
  description: 'Sign in to your account to discover meaningful connections.',
  keywords: 'signin, login, authentication, social discovery',
  robots: 'noindex, nofollow', // Don't index auth pages
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Suspense fallback={<div>Loading...</div>}>
        <UnifiedAuth defaultMode="signin" />
      </Suspense>
    </div>
  )
}