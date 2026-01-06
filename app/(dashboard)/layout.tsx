import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar'
import { DashboardFooter } from '@/components/dashboard/dashboard-footer'

// Next.js 16 Metadata API for dashboard
export const metadata: Metadata = {
  title: {
    default: 'Dashboard - Find Your King',
    template: '%s • Find Your King'
  },
  description: 'Your personal dashboard for discovering connections and managing your profile.',
  robots: {
    index: false,
    follow: false,
  },
}

// Server Component for Dashboard Layout with Next.js 16 patterns
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Server-side auth check
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/auth/login')
  }

  // Get user profile for sidebar
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-slate-900 flex">
      {/* Sidebar */}
      <DashboardSidebar user={user} profile={profile} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <DashboardHeader user={user} profile={profile} />

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="container mx-auto px-6 py-8">
            {children}
          </div>
        </main>

        {/* Footer */}
        <DashboardFooter />
      </div>
    </div>
  )
}