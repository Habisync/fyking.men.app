import { Suspense } from 'react'
import { Sparkles, Loader2, Crown, Diamond } from 'lucide-react'

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-amber-950/20 to-slate-950">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 blur-3xl animate-pulse" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.15),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(168,85,247,0.15),transparent_70%)]" />
      
      {/* Floating luxury particles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-amber-400/30 rounded-full animate-pulse" />
        <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-rose-400/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-1/4 left-3/4 w-2 h-2 bg-purple-400/30 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
      </div>
      
      {/* Loading content */}
      <div className="relative">
        <div className="backdrop-blur-2xl bg-white/5 p-16 rounded-3xl border border-white/10 shadow-2xl">
          <div className="flex flex-col items-center space-y-8">
            {/* Luxury animated logo */}
            <div className="relative">
              <div className="w-24 h-24 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 rounded-full animate-pulse shadow-lg shadow-amber-500/25" />
                <div className="absolute inset-2 bg-slate-950 rounded-full flex items-center justify-center">
                  <div className="relative">
                    <Crown className="w-12 h-12 text-amber-400 animate-pulse" />
                    <div className="absolute -inset-1 bg-amber-400/20 rounded-full blur-xl animate-pulse" />
                  </div>
                </div>
              </div>
              
              {/* Luxury orbiting particles */}
              <div className="absolute inset-0">
                <div className="w-2 h-2 bg-amber-400 rounded-full absolute top-0 left-1/2 -translate-x-1/2 animate-spin" />
                <div className="w-2 h-2 bg-rose-400 rounded-full absolute bottom-0 left-1/2 -translate-x-1/2 animate-spin" style={{ animationDelay: '0.5s' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full absolute top-1/2 left-0 -translate-y-1/2 animate-spin" style={{ animationDelay: '1s' }} />
                <div className="w-2 h-2 bg-white rounded-full absolute top-1/2 right-0 -translate-y-1/2 animate-spin" style={{ animationDelay: '1.5s' }} />
              </div>
            </div>
            
            {/* Luxury loading text */}
            <div className="text-center space-y-4">
              <div className="flex items-center space-x-3">
                <Diamond className="w-5 h-5 text-amber-400" />
                <h2 className="text-2xl font-bold text-white tracking-wide">
                  Horus Ω Oracle
                </h2>
                <Diamond className="w-5 h-5 text-purple-400" />
              </div>
              <p className="text-white/60 font-light tracking-wide">
                Initializing divine intelligence...
              </p>
              
              {/* Luxury loading bars */}
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-amber-400 rounded-full animate-bounce" />
                <div className="w-3 h-3 bg-rose-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
            
            {/* Luxury progress indicator */}
            <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 rounded-full animate-pulse" 
                   style={{ width: '75%', animation: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} />
            </div>
            
            {/* Luxury status */}
            <div className="flex items-center space-x-2 text-white/40 text-sm font-light tracking-wide">
              <Sparkles className="w-4 h-4" />
              <span>Transcendent systems online</span>
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
