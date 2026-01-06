'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { DashboardHeader } from './dashboard-header'
import { DashboardSidebar } from './dashboard-sidebar'
import { DashboardFooter } from './dashboard-footer'
import { useUser } from '@/lib/hooks/use-user'
import { HorusAnalytics } from '@/lib/horus-analytics'
import { cn } from '@/lib/utils'

interface DashboardShellProps {
  children: React.ReactNode
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, profile, loading } = useUser()
  const pathname = usePathname()

  // Track page views
  useEffect(() => {
    if (pathname && user) {
      HorusAnalytics.trackUserJourney(user.id, 'page_view', { page: pathname })
    }
  }, [pathname, user])

  // Handle loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    )
  }

  // Handle no user state
  if (!user) {
    return null // This should be handled by middleware
  }

  return (
    <div className="min-h-screen bg-slate-900 flex">
      {/* Sidebar */}
      <div className={cn(
        "transition-all duration-300 ease-in-out",
        sidebarCollapsed ? "w-16" : "w-64"
      )}>
        <DashboardSidebar
          user={user}
          profile={profile}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <DashboardHeader
          user={user}
          profile={profile}
          onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="min-h-full">
            {children}
          </div>
        </main>

        {/* Footer */}
        <DashboardFooter />
      </div>

      {/* Mobile Overlay */}
      {sidebarCollapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarCollapsed(false)}
        />
      )}
    </div>
  )
}