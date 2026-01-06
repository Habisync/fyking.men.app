import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Next.js 16 Metadata API for auth pages
export const metadata: Metadata = {
  title: {
    default: 'Sign In - Find Your King',
    template: '%s • Find Your King'
  },
  description: 'Sign in to your Find Your King account to discover meaningful connections.',
  robots: {
    index: false,
    follow: false,
  },
}

// Server Component for Auth Layout with Next.js 16 patterns
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Server-side auth check - redirect authenticated users
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/protected')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '4s' }} />
      </div>

      {/* Auth Container */}
      <div className="relative w-full max-w-md">
        {/* Logo/Branding */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
            Find Your King
          </h1>
          <p className="text-slate-400 text-sm">
            Discover meaningful connections
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700 rounded-2xl p-8 shadow-2xl">
          {children}
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-slate-500 text-sm">
            By continuing, you agree to our{' '}
            <a href="/terms" className="text-cyan-400 hover:text-cyan-300 underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="/privacy" className="text-cyan-400 hover:text-cyan-300 underline">
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}