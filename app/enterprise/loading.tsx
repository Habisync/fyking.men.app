export default function EnterpriseLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-6 py-20">
        <div className="animate-pulse space-y-12">
          {/* Hero skeleton */}
          <div className="text-center space-y-8 max-w-4xl mx-auto">
            <div className="h-8 bg-slate-800/50 rounded-lg w-48 mx-auto"></div>
            <div className="h-20 bg-slate-800/50 rounded-xl w-full"></div>
            <div className="h-6 bg-slate-800/50 rounded-lg w-3/4 mx-auto"></div>
            <div className="flex gap-4 justify-center">
              <div className="h-12 bg-slate-800/50 rounded-lg w-48"></div>
              <div className="h-12 bg-slate-800/50 rounded-lg w-48"></div>
            </div>
          </div>

          {/* Features skeleton */}
          <div className="grid md:grid-cols-3 gap-6 mt-16">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-slate-800/50 rounded-2xl"></div>
            ))}
          </div>
        </div>
        
        <div className="text-center mt-12">
          <div className="inline-flex items-center space-x-2">
            <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    </div>
  )
}
