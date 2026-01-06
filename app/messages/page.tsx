import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Messages | Find Your King',
  description: 'Chat with your connections',
}

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0e0f15] via-[#12131a] to-[#1a1b26]">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">Messages</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Placeholder content */}
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Recent Conversations</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-600 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">John Doe</p>
                  <p className="text-gray-400 text-sm">Hey, how are you?</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-600 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">Jane Smith</p>
                  <p className="text-gray-400 text-sm">Thanks for the coffee!</p>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Group Chats</h3>
            <p className="text-gray-400">Join group conversations</p>
          </div>
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-white mb-4">AI Assistant</h3>
            <p className="text-gray-400">Chat with Horus Ω</p>
          </div>
        </div>
      </div>
    </div>
  )
}