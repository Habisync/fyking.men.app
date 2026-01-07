'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface VirtualGift {
  id: string
  name: string
  description?: string
  icon_url: string
  price: number
  category: 'flowers' | 'drinks' | 'romantic' | 'fun' | 'premium'
  is_animated: boolean
}

export interface SentGift {
  id: string
  gift_id: string
  sender_id: string
  recipient_id: string
  message?: string
  is_anonymous: boolean
  created_at: string
  gift?: VirtualGift
  sender?: {
    id: string
    full_name: string
    avatar_url: string
  }
}

export interface UserCredits {
  id: string
  user_id: string
  coins: number
  premium_coins: number
  last_daily_claim?: string
}

export function useGifts(userId: string) {
  const supabase = createClient()
  const [availableGifts, setAvailableGifts] = useState<VirtualGift[]>([])
  const [receivedGifts, setReceivedGifts] = useState<SentGift[]>([])
  const [sentGifts, setSentGifts] = useState<SentGift[]>([])
  const [credits, setCredits] = useState<UserCredits | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch available gifts
  const fetchGifts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('virtual_gifts')
        .select('*')
        .order('price', { ascending: true })

      if (error) throw error
      setAvailableGifts(data || [])
    } catch (err: any) {
      console.error('Failed to fetch gifts:', err)
    }
  }, [])

  // Fetch user credits
  const fetchCredits = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('user_credits')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      setCredits(data || { user_id: userId, coins: 0, premium_coins: 0 } as any)
    } catch (err: any) {
      console.error('Failed to fetch credits:', err)
    }
  }, [userId])

  // Fetch received gifts
  const fetchReceivedGifts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('sent_gifts')
        .select(`
          *,
          gift:virtual_gifts(*),
          sender:profiles!sender_id(id, full_name, avatar_url)
        `)
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      setReceivedGifts(data || [])
    } catch (err: any) {
      console.error('Failed to fetch received gifts:', err)
    }
  }, [userId])

  // Fetch sent gifts
  const fetchSentGifts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('sent_gifts')
        .select(`
          *,
          gift:virtual_gifts(*)
        `)
        .eq('sender_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      setSentGifts(data || [])
    } catch (err: any) {
      console.error('Failed to fetch sent gifts:', err)
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    setIsLoading(true)
    Promise.all([
      fetchGifts(),
      fetchCredits(),
      fetchReceivedGifts(),
      fetchSentGifts(),
    ]).finally(() => setIsLoading(false))
  }, [fetchGifts, fetchCredits, fetchReceivedGifts, fetchSentGifts])

  // Send gift
  const sendGift = useCallback(async (
    giftId: string,
    recipientId: string,
    options?: { message?: string; isAnonymous?: boolean }
  ) => {
    setError(null)

    try {
      const gift = availableGifts.find(g => g.id === giftId)
      if (!gift) throw new Error('Gift not found')

      if (!credits || credits.coins < gift.price) {
        throw new Error('Not enough coins')
      }

      // Deduct coins
      const { error: creditError } = await supabase
        .from('user_credits')
        .update({
          coins: credits.coins - gift.price,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)

      if (creditError) throw creditError

      // Send gift
      const { data, error: sendError } = await supabase
        .from('sent_gifts')
        .insert({
          gift_id: giftId,
          sender_id: userId,
          recipient_id: recipientId,
          message: options?.message,
          is_anonymous: options?.isAnonymous ?? false,
        })
        .select()
        .single()

      if (sendError) throw sendError

      // Create notification for recipient
      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'system',
        title: 'You received a gift! 🎁',
        content: options?.isAnonymous
          ? 'Someone sent you a gift!'
          : `Someone sent you a ${gift.name}!`,
        data: { gift_id: giftId, sender_anonymous: options?.isAnonymous },
      })

      // Update local state
      setCredits(prev => prev ? { ...prev, coins: prev.coins - gift.price } : null)
      await fetchSentGifts()

      return data
    } catch (err: any) {
      setError(err.message || 'Failed to send gift')
      return null
    }
  }, [userId, availableGifts, credits, fetchSentGifts])

  // Claim daily coins
  const claimDailyCoins = useCallback(async () => {
    setError(null)

    try {
      const { data, error } = await supabase.rpc('claim_daily_coins', {
        p_user_id: userId,
      })

      if (error) throw error

      if (data.success) {
        await fetchCredits()
        return { success: true, coinsAdded: data.coins_added, totalCoins: data.total_coins }
      } else {
        return { success: false, message: data.message, nextClaim: data.next_claim }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to claim daily coins')
      return { success: false, message: err.message }
    }
  }, [userId, fetchCredits])

  // Check if can claim daily
  const canClaimDaily = useCallback((): boolean => {
    if (!credits?.last_daily_claim) return true
    const lastClaim = new Date(credits.last_daily_claim)
    const now = new Date()
    return now.getTime() - lastClaim.getTime() >= 24 * 60 * 60 * 1000
  }, [credits])

  // Get time until next claim
  const getTimeUntilNextClaim = useCallback((): string => {
    if (!credits?.last_daily_claim || canClaimDaily()) return 'Now'

    const lastClaim = new Date(credits.last_daily_claim)
    const nextClaim = new Date(lastClaim.getTime() + 24 * 60 * 60 * 1000)
    const now = new Date()
    const diff = nextClaim.getTime() - now.getTime()

    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    return `${hours}h ${minutes}m`
  }, [credits, canClaimDaily])

  // Get gifts by category
  const getGiftsByCategory = useCallback((category: VirtualGift['category']) => {
    return availableGifts.filter(g => g.category === category)
  }, [availableGifts])

  return {
    availableGifts,
    receivedGifts,
    sentGifts,
    credits,
    isLoading,
    error,
    sendGift,
    claimDailyCoins,
    canClaimDaily,
    getTimeUntilNextClaim,
    getGiftsByCategory,
    refresh: () => Promise.all([
      fetchGifts(),
      fetchCredits(),
      fetchReceivedGifts(),
      fetchSentGifts(),
    ]),
  }
}
