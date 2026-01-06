'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Global error:', error)
  }, [error])

  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-red-900 p-4">
          <div className="max-w-md w-full space-y-8 text-center">
            <div className="space-y-4">
              <h1 className="text-6xl font-bold text-red-600 dark:text-red-400">⚠️</h1>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                Something went wrong!
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                An unexpected error occurred. Our team has been notified.
              </p>
              {error.digest && (
                <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                  Error ID: {error.digest}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={reset} className="bg-red-600 hover:bg-red-700">
                Try again
              </Button>
              <Button variant="outline" onClick={() => window.location.href = '/'}>
                Go to homepage
              </Button>
            </div>
          </div>
        </div>
      </body>
    </html>
  )
}
