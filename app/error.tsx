'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RefreshCw, Home, Crown, Diamond } from 'lucide-react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Horus Ω Oracle Error:', error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-amber-950/20 to-slate-950 p-4">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 blur-3xl animate-pulse" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(251,191,36,0.15),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.15),transparent_70%)]" />
      
      {/* Floating luxury particles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/3 w-2 h-2 bg-amber-400/30 rounded-full animate-pulse" />
        <div className="absolute top-2/3 right-1/3 w-3 h-3 bg-rose-400/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-1/3 left-2/3 w-2 h-2 bg-purple-400/30 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
      </div>
      
      <div className="relative max-w-lg w-full space-y-8 text-center">
        <div className="backdrop-blur-2xl bg-white/5 p-12 rounded-3xl border border-white/10 shadow-2xl space-y-6">
          {/* Luxury error icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/25">
                <AlertTriangle className="w-12 h-12 text-white animate-pulse" />
              </div>
              {/* Luxury pulsing ring */}
              <div className="absolute inset-0 rounded-full border-2 border-amber-500/30 animate-ping" />
              <div className="absolute -inset-4 rounded-full border border-rose-500/20 animate-ping" style={{ animationDelay: '0.5s' }} />
            </div>
          </div>
          
          {/* Luxury error message */}
          <div className="space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <Crown className="w-6 h-6 text-amber-400" />
              <h1 className="text-3xl font-bold text-white tracking-wide">
                Transcendent Error Detected
              </h1>
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <p className="text-white/60 text-lg leading-relaxed font-light">
              The Horus Ω Oracle encountered an unexpected cosmic disturbance. 
              Our divine intelligence is harmonizing the dimensional frequencies.
            </p>
            
            {/* Error details (development only) */}
            {process.env.NODE_ENV === 'development' && error.message && (
              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl backdrop-blur-sm">
                <p className="text-sm text-amber-300 font-mono break-all">
                  {error.message}
                </p>
                {error.digest && (
                  <p className="text-xs text-amber-400 mt-2">
                    Quantum Signature: {error.digest}
                  </p>
                )}
              </div>
            )}
          </div>
          
          {/* Luxury action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={reset}
              className="bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 hover:from-amber-600 hover:via-rose-600 hover:to-purple-600 text-white font-semibold shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-500 border border-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Harmonize Oracle
            </Button>
            <Link href="/">
              <Button 
                variant="outline" 
                className="border-2 border-white/20 text-white hover:bg-white/10 backdrop-blur-sm transition-all duration-500"
              >
                <Home className="w-4 h-4 mr-2" />
                Return to Excellence
              </Button>
            </Link>
          </div>
          
          {/* Luxury help text */}
          <div className="text-center space-y-2">
            <p className="text-white/40 text-sm font-light tracking-wide">
              Should this transcendent disturbance persist,
            </p>
            <p className="text-white/30 text-xs font-light tracking-widest">
              The cosmic council has been notified for immediate intervention.
            </p>
          </div>
          
          {/* Luxury footer */}
          <div className="flex items-center justify-center space-x-2 pt-4 border-t border-white/10">
            <Diamond className="w-4 h-4 text-amber-400" />
            <p className="text-white/50 text-xs font-light tracking-wider">
              Horus Ω Oracle Systems
            </p>
            <Diamond className="w-4 h-4 text-purple-400" />
          </div>
        </div>
      </div>
    </div>
  )
}
