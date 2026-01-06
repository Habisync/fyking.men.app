// Next.js 16: Marketing Route Group Layout
// Shared layout for all marketing/public pages (explore, events, ai, filters, tempobook)
// No authentication required - these are public facing

import { Suspense } from 'react';
import { LoadingSkeleton } from '@/components/loading-screen';

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  'use cache'; // Cache marketing layout for performance

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Marketing Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
                Find Your King
              </h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="/explore" className="text-gray-700 hover:text-pink-600 transition-colors">Explore</a>
              <a href="/events" className="text-gray-700 hover:text-pink-600 transition-colors">Events</a>
              <a href="/ai" className="text-gray-700 hover:text-pink-600 transition-colors">AI Match</a>
              <a href="/login" className="text-pink-600 hover:text-pink-700 transition-colors font-medium">Login</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Suspense fallback={<LoadingSkeleton className="h-screen" />}>
          {children}
        </Suspense>
      </main>

      {/* Marketing Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p>&copy; 2024 Find Your King. Making connections magical.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
