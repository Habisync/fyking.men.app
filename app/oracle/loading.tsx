export default function OracleLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <div className="animate-pulse space-y-6">
          {/* Header skeleton */}
          <div className="h-16 bg-slate-800/50 rounded-xl w-1/2"></div>
          
          {/* Chat messages skeleton */}
          <div className="space-y-4">
            <div className="flex justify-start">
              <div className="h-20 bg-slate-800/50 rounded-2xl w-3/4"></div>
            </div>
            <div className="flex justify-end">
              <div className="h-16 bg-purple-800/50 rounded-2xl w-2/3"></div>
            </div>
            <div className="flex justify-start">
              <div className="h-24 bg-slate-800/50 rounded-2xl w-4/5"></div>
            </div>
          </div>

          {/* Input skeleton */}
          <div className="h-14 bg-slate-800/50 rounded-xl w-full"></div>
        </div>
        
        <div className="text-center">
          <div className="inline-flex items-center space-x-2">
            <div className="w-3 h-3 bg-cyan-500 rounded-full animate-bounce"></div>
            <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-3 h-3 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
          <p className="mt-2 text-sm text-slate-400">Loading AI Chat...</p>
        </div>
      </div>
    </div>
  )
}
