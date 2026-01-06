import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Settings | Find Your King',
  description: 'Manage your account settings',
}

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0e0f15] via-[#12131a] to-[#1a1b26]">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">Settings</h1>
        <div className="max-w-2xl mx-auto">
          <div className="bg-[#12131a] border border-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-semibold text-white mb-6">Account Settings</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">Profile Visibility</label>
                <select className="w-full bg-[#0e0f15] border border-gray-700 text-white rounded px-3 py-2">
                  <option>Public</option>
                  <option>Private</option>
                  <option>Friends Only</option>
                </select>
              </div>
              <div>
                <label className="block text-white font-medium mb-2">Notifications</label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input type="checkbox" className="mr-2" defaultChecked />
                    <span className="text-gray-300">Email notifications</span>
                  </label>
                  <label className="flex items-center">
                    <input type="checkbox" className="mr-2" defaultChecked />
                    <span className="text-gray-300">Push notifications</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-white font-medium mb-2">Theme</label>
                <select className="w-full bg-[#0e0f15] border border-gray-700 text-white rounded px-3 py-2">
                  <option>Dark</option>
                  <option>Light</option>
                  <option>System</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}