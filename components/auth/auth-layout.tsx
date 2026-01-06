'use client'

import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  children: ReactNode
  title?: string
  subtitle?: string
  backgroundVariant?: 'gradient' | 'pattern' | 'solid'
  className?: string
}

export function AuthLayout({
  children,
  title,
  subtitle,
  backgroundVariant = 'gradient',
  className
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-sm">
        {title && (
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-foreground">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
