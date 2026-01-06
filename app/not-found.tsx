import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Search, Compass, Sparkles, Ghost, Diamond, Crown } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 p-4">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-rose-500/10 blur-3xl animate-pulse" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.15),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(168,85,247,0.15),transparent_70%)]" />
      
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-amber-400/30 rounded-full animate-pulse" />
        <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-purple-400/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-1/4 left-3/4 w-2 h-2 bg-rose-400/30 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
      </div>
      
      <div className="relative max-w-lg w-full space-y-8 text-center">
        <div className="backdrop-blur-2xl bg-white/5 p-12 rounded-3xl border border-white/10 shadow-2xl space-y-6">
          {/* Luxury 404 display */}
          <div className="relative">
            <div className="text-[120px] md:text-[180px] font-black text-white/5 leading-none select-none tracking-wider">
              404
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3">
              <div className="relative">
                <Crown className="w-20 h-20 text-amber-400 animate-pulse" />
                <div className="absolute -inset-2 bg-amber-400/20 rounded-full blur-xl animate-pulse" />
              </div>
              <Diamond className="w-8 h-8 text-purple-400 animate-bounce" />
            </div>
            
            {/* Orbiting luxury elements */}
            <div className="absolute inset-0">
              <div className="w-2 h-2 bg-amber-400 rounded-full absolute top-0 left-1/2 -translate-x-1/2 animate-spin" />
              <div className="w-2 h-2 bg-purple-400 rounded-full absolute bottom-0 left-1/2 -translate-x-1/2 animate-spin" style={{ animationDelay: '0.5s' }} />
              <div className="w-2 h-2 bg-rose-400 rounded-full absolute top-1/2 left-0 -translate-y-1/2 animate-spin" style={{ animationDelay: '1s' }} />
              <div className="w-2 h-2 bg-white rounded-full absolute top-1/2 right-0 -translate-y-1/2 animate-spin" style={{ animationDelay: '1.5s' }} />
            </div>
          </div>

          {/* Luxury message */}
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-wide">
              Beyond the Digital Realm
            </h1>
            <p className="text-white/60 text-lg leading-relaxed font-light">
              The destination you seek exists beyond mortal comprehension. 
              Even the Horus Ω Oracle cannot pierce this dimensional veil.
            </p>
          </div>

          {/* Luxury actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/" className="group">
              <Button className="w-full sm:w-auto gap-2 bg-gradient-to-r from-amber-500 via-purple-500 to-rose-500 hover:from-amber-600 hover:via-purple-600 hover:to-rose-600 text-white font-semibold shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-500 group-hover:scale-105 border border-white/20">
                <Home className="w-4 h-4" />
                Return to Excellence
              </Button>
            </Link>
            <Link href="/explore" className="group">
              <Button variant="outline" className="w-full sm:w-auto gap-2 border-2 border-white/20 text-white hover:bg-white/10 backdrop-blur-sm transition-all duration-500 group-hover:scale-105">
                <Compass className="w-4 h-4" />
                Discover Realms
              </Button>
            </Link>
          </div>

          {/* Luxury help text */}
          <div className="text-center space-y-2">
            <p className="text-white/40 text-sm font-light tracking-wide">
              Should this dimensional anomaly persist,
            </p>
            <p className="text-white/30 text-xs font-light tracking-widest">
              The cosmic council has been notified of this transcendent disturbance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
