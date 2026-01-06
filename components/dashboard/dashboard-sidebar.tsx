'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  Heart,
  MessageCircle,
  User,
  Settings,
  Home,
  Sparkles,
  TrendingUp,
  Users,
  Search
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

interface DashboardSidebarProps {
  user: any
  profile: any
  collapsed?: boolean
  onToggle?: () => void
}

const navigation = [
  {
    name: 'Dashboard',
    href: '/protected',
    icon: Home,
    description: 'Overview & insights'
  },
  {
    name: 'Discover',
    href: '/explore',
    icon: Search,
    description: 'Find new connections',
    badge: 'New'
  },
  {
    name: 'Matches',
    href: '/matches',
    icon: Heart,
    description: 'Your matches',
    badge: '12'
  },
  {
    name: 'Messages',
    href: '/messages',
    icon: MessageCircle,
    description: 'Chat with matches',
    badge: '3'
  },
  {
    name: 'Oracle AI',
    href: '/oracle',
    icon: Sparkles,
    description: 'AI-powered insights'
  }
]

const secondaryNavigation = [
  {
    name: 'Profile',
    href: '/profile',
    icon: User,
    description: 'Manage your profile'
  },
  {
    name: 'Analytics',
    href: '/analytics',
    icon: TrendingUp,
    description: 'Your activity stats'
  },
  {
    name: 'Settings',
    href: '/settings',
    icon: Settings,
    description: 'App preferences'
  }
]

export function DashboardSidebar({ user, profile }: DashboardSidebarProps) {
  const pathname = usePathname()

  return (
    <div className="w-64 bg-slate-800/95 backdrop-blur-xl border-r border-slate-700 flex flex-col">
      {/* User Profile Section */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center space-x-3 mb-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={profile?.avatar_url} />
            <AvatarFallback className="bg-gradient-to-r from-cyan-400 to-purple-400 text-white">
              {user.email?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-semibold truncate">
              {profile?.full_name || user.email?.split('@')[0]}
            </h3>
            <p className="text-slate-400 text-sm truncate">
              {profile?.location || 'Location not set'}
            </p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-700/50 rounded-lg p-2">
            <div className="text-lg font-bold text-cyan-400">0</div>
            <div className="text-xs text-slate-400">Likes</div>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-2">
            <div className="text-lg font-bold text-purple-400">12</div>
            <div className="text-xs text-slate-400">Matches</div>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-2">
            <div className="text-lg font-bold text-pink-400">3</div>
            <div className="text-xs text-slate-400">Messages</div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-cyan-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              )}
            >
              <item.icon className={cn(
                'mr-3 h-5 w-5 flex-shrink-0',
                isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-300'
              )} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="truncate">{item.name}</span>
                  {item.badge && (
                    <Badge
                      variant={item.badge === 'New' ? 'default' : 'secondary'}
                      className={cn(
                        'ml-2 h-5 px-2 text-xs',
                        item.badge === 'New'
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-slate-600'
                      )}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {item.description}
                </p>
              </div>
            </Link>
          )
        })}
      </nav>

      <Separator className="bg-slate-700 mx-4" />

      {/* Secondary Navigation */}
      <nav className="px-4 py-4 space-y-1">
        {secondaryNavigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200',
                isActive
                  ? 'bg-slate-700/80 text-white'
                  : 'text-slate-400 hover:text-slate-300 hover:bg-slate-700/30'
              )}
            >
              <item.icon className="mr-3 h-4 w-4 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="truncate">{item.name}</span>
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Upgrade CTA */}
      <div className="p-4 border-t border-slate-700">
        <div className="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-medium text-white">Premium Features</span>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Unlock unlimited matches and advanced AI insights
          </p>
          <Button
            size="sm"
            className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600 text-white text-xs"
          >
            Upgrade Now
          </Button>
        </div>
      </div>
    </div>
  )
}