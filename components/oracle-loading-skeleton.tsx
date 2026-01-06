'use client'

import { Skeleton } from '@/components/ui/skeleton'

export function OracleLoadingSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Header skeleton */}
      <div className="text-center space-y-4">
        <Skeleton className="h-12 w-48 mx-auto bg-slate-800" />
        <Skeleton className="h-6 w-96 mx-auto bg-slate-800" />
      </div>
      
      {/* Chat interface skeleton */}
      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 p-6">
        {/* Messages area skeleton */}
        <div className="space-y-4 mb-6 h-96">
          <div className="flex justify-start">
            <div className="space-y-2 max-w-md">
              <Skeleton className="h-4 w-32 bg-slate-800" />
              <Skeleton className="h-20 w-full bg-slate-800 rounded-lg" />
            </div>
          </div>
          
          <div className="flex justify-end">
            <div className="space-y-2 max-w-md">
              <Skeleton className="h-4 w-32 bg-slate-800 ml-auto" />
              <Skeleton className="h-16 w-full bg-slate-800 rounded-lg" />
            </div>
          </div>
          
          <div className="flex justify-start">
            <div className="space-y-2 max-w-md">
              <Skeleton className="h-4 w-32 bg-slate-800" />
              <Skeleton className="h-24 w-full bg-slate-800 rounded-lg" />
            </div>
          </div>
        </div>
        
        {/* Input area skeleton */}
        <div className="border-t border-slate-800 pt-4">
          <div className="flex gap-3">
            <Skeleton className="h-12 flex-1 bg-slate-800 rounded-lg" />
            <Skeleton className="h-12 w-12 bg-slate-800 rounded-lg" />
          </div>
        </div>
      </div>
      
      {/* Features skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-slate-900/50 backdrop-blur-sm rounded-xl border border-slate-800 p-4">
            <Skeleton className="h-8 w-8 bg-slate-800 rounded-lg mb-3" />
            <Skeleton className="h-4 w-full bg-slate-800 mb-2" />
            <Skeleton className="h-3 w-3/4 bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  )
}
