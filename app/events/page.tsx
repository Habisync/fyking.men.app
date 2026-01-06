import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Events | Find Your King',
  description: 'Discover and join amazing events',
}

export default function EventsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0e0f15] via-[#12131a] to-[#1a1b26]">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">Events</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Placeholder content */}
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Speed Dating Event</h3>
            <p className="text-gray-400 mb-2">Friday, 7 PM</p>
            <p className="text-gray-400">Meet new people in a fun environment</p>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Networking Mixer</h3>
            <p className="text-gray-400 mb-2">Saturday, 6 PM</p>
            <p className="text-gray-400">Connect with professionals</p>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Outdoor Adventure</h3>
            <p className="text-gray-400 mb-2">Sunday, 10 AM</p>
            <p className="text-gray-400">Hiking and getting to know people</p>
          </div>
        </div>
      </div>
    </div>
  )
}