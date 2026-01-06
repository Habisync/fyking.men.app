'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'

export default function ProtectedPage() {
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-5xl font-bold text-white mb-8">Welcome {user?.email}! 👑</h1>
        <div className="grid gap-6">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-white">
            <h2 className="text-3xl font-bold mb-4">🤖 AI Auto-Reply</h2>
            <p>Smart conversation suggestions powered by GPT-4</p>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-white">
            <h2 className="text-3xl font-bold mb-4">💬 Real-time Chat</h2>
            <p>Instant messaging with typing indicators and read receipts</p>
          </div>
        </div>
        <Button onClick={async () => {
          await createClient().auth.signOut()
          window.location.href = '/auth/login'
        }} className="mt-8">Sign Out</Button>
      </div>
    </div>
  )
}
