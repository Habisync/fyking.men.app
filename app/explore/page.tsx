import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Explore | Find Your King',
  description: 'Discover amazing people and connections',
}

export default function ExplorePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0e0f15] via-[#12131a] to-[#1a1b26]">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">Explore</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Placeholder content */}
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Discover New Connections</h3>
            <p className="text-gray-400">Find amazing people to connect with</p>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Nearby Matches</h3>
            <p className="text-gray-400">See who's around you</p>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Interest Groups</h3>
            <p className="text-gray-400">Join communities of like-minded people</p>
          </div>
        </div>
      </div>
    </div>
  )
}