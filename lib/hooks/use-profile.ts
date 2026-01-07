'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadAvatar, uploadPhoto, compressImage, storageManager } from '@/lib/supabase/storage'

export interface Profile {
  id: string
  email?: string
  full_name?: string
  bio?: string
  avatar_url?: string
  location?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say'
  seeking?: 'male' | 'female' | 'everyone' | 'prefer-not-to-say'
  interests?: string[]
  occupation?: string
  education?: string
  height?: number
  smoking?: 'never' | 'sometimes' | 'regularly' | 'prefer-not-to-say'
  drinking?: 'never' | 'sometimes' | 'regularly' | 'prefer-not-to-say'
  religion?: string
  political_views?: string
  latitude?: number
  longitude?: number
  is_online?: boolean
  last_seen_at?: string
  premium_tier?: 'free' | 'basic' | 'gold' | 'platinum'
  verification_status?: 'unverified' | 'pending' | 'verified' | 'rejected'
  profile_completion?: number
  onboarding_completed?: boolean
  created_at: string
  updated_at: string
}

export interface ProfilePhoto {
  id: string
  user_id: string
  photo_url: string
  is_primary: boolean
  order_index: number
  created_at: string
}

export interface UserPreferences {
  id: string
  user_id: string
  age_min: number
  age_max: number
  distance_max: number
  show_me: 'everyone' | 'men' | 'women'
}

export function useProfile(userId: string) {
  const supabase = createClient()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [photos, setPhotos] = useState<ProfilePhoto[]>([])
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch profile data
  const fetchProfile = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (profileError && profileError.code !== 'PGRST116') throw profileError

      // Fetch photos
      const { data: photosData, error: photosError } = await supabase
        .from('user_photos')
        .select('*')
        .eq('user_id', userId)
        .order('order_index', { ascending: true })

      if (photosError) throw photosError

      // Fetch preferences
      const { data: prefsData, error: prefsError } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (prefsError && prefsError.code !== 'PGRST116') throw prefsError

      setProfile(profileData)
      setPhotos(photosData || [])
      setPreferences(prefsData)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch profile')
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    if (userId) {
      fetchProfile()
    }
  }, [userId, fetchProfile])

  // Update profile
  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    setIsSaving(true)
    setError(null)

    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (updateError) throw updateError

      setProfile(data)
      return data
    } catch (err: any) {
      setError(err.message || 'Failed to update profile')
      return null
    } finally {
      setIsSaving(false)
    }
  }, [userId])

  // Update avatar
  const updateAvatar = useCallback(async (file: File) => {
    setIsSaving(true)
    setError(null)

    try {
      // Compress image
      const compressedFile = await compressImage(file, 500, 0.9)

      // Upload to storage
      const { url, error: uploadError } = await uploadAvatar(userId, compressedFile)
      if (uploadError) throw new Error(uploadError)

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('id', userId)

      if (updateError) throw updateError

      setProfile(prev => prev ? { ...prev, avatar_url: url } : null)
      return url
    } catch (err: any) {
      setError(err.message || 'Failed to update avatar')
      return null
    } finally {
      setIsSaving(false)
    }
  }, [userId])

  // Add photo
  const addPhoto = useCallback(async (file: File) => {
    setIsSaving(true)
    setError(null)

    try {
      // Compress image
      const compressedFile = await compressImage(file, 1200, 0.85)

      // Get next index
      const nextIndex = photos.length

      // Upload to storage
      const { url, error: uploadError } = await uploadPhoto(userId, compressedFile, nextIndex)
      if (uploadError) throw new Error(uploadError)

      // Create photo record
      const { data, error: insertError } = await supabase
        .from('user_photos')
        .insert({
          user_id: userId,
          photo_url: url,
          is_primary: photos.length === 0,
          order_index: nextIndex,
        })
        .select()
        .single()

      if (insertError) throw insertError

      setPhotos(prev => [...prev, data])
      return data
    } catch (err: any) {
      setError(err.message || 'Failed to add photo')
      return null
    } finally {
      setIsSaving(false)
    }
  }, [userId, photos.length])

  // Delete photo
  const deletePhoto = useCallback(async (photoId: string) => {
    setIsSaving(true)
    setError(null)

    try {
      const photo = photos.find(p => p.id === photoId)
      if (!photo) throw new Error('Photo not found')

      // Delete from database
      const { error: deleteError } = await supabase
        .from('user_photos')
        .delete()
        .eq('id', photoId)

      if (deleteError) throw deleteError

      // Delete from storage
      const pathParts = photo.photo_url.split('/')
      const storagePath = pathParts.slice(-2).join('/')
      await storageManager.delete('photos', storagePath)

      setPhotos(prev => prev.filter(p => p.id !== photoId))

      // If was primary, make first remaining photo primary
      if (photo.is_primary && photos.length > 1) {
        const nextPrimary = photos.find(p => p.id !== photoId)
        if (nextPrimary) {
          await setPrimaryPhoto(nextPrimary.id)
        }
      }

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to delete photo')
      return false
    } finally {
      setIsSaving(false)
    }
  }, [photos])

  // Set primary photo
  const setPrimaryPhoto = useCallback(async (photoId: string) => {
    setIsSaving(true)

    try {
      // Unset current primary
      await supabase
        .from('user_photos')
        .update({ is_primary: false })
        .eq('user_id', userId)
        .eq('is_primary', true)

      // Set new primary
      const { error } = await supabase
        .from('user_photos')
        .update({ is_primary: true })
        .eq('id', photoId)

      if (error) throw error

      setPhotos(prev =>
        prev.map(p => ({
          ...p,
          is_primary: p.id === photoId,
        }))
      )

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to set primary photo')
      return false
    } finally {
      setIsSaving(false)
    }
  }, [userId])

  // Reorder photos
  const reorderPhotos = useCallback(async (photoIds: string[]) => {
    setIsSaving(true)

    try {
      const updates = photoIds.map((id, index) => ({
        id,
        user_id: userId,
        order_index: index,
      }))

      for (const update of updates) {
        await supabase
          .from('user_photos')
          .update({ order_index: update.order_index })
          .eq('id', update.id)
      }

      setPhotos(prev =>
        [...prev].sort((a, b) => photoIds.indexOf(a.id) - photoIds.indexOf(b.id))
      )

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to reorder photos')
      return false
    } finally {
      setIsSaving(false)
    }
  }, [userId])

  // Update preferences
  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    setIsSaving(true)
    setError(null)

    try {
      const { data, error: updateError } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          ...preferences,
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (updateError) throw updateError

      setPreferences(data)
      return data
    } catch (err: any) {
      setError(err.message || 'Failed to update preferences')
      return null
    } finally {
      setIsSaving(false)
    }
  }, [userId, preferences])

  // Update location
  const updateLocation = useCallback(async (latitude: number, longitude: number) => {
    return updateProfile({ latitude, longitude })
  }, [updateProfile])

  // Get current location
  const getCurrentLocation = useCallback(async (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setError('Geolocation is not supported')
        resolve(null)
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          resolve({ lat: latitude, lng: longitude })
        },
        (err) => {
          setError('Failed to get location: ' + err.message)
          resolve(null)
        },
        { enableHighAccuracy: true, timeout: 10000 }
      )
    })
  }, [])

  // Calculate profile completion percentage
  const getProfileCompletion = useCallback((): number => {
    if (!profile) return 0

    const fields = [
      profile.full_name,
      profile.bio,
      profile.avatar_url,
      profile.date_of_birth,
      profile.gender,
      profile.location,
      profile.occupation,
      profile.interests?.length,
      photos.length > 0,
    ]

    const completed = fields.filter(Boolean).length
    return Math.round((completed / fields.length) * 100)
  }, [profile, photos])

  return {
    profile,
    photos,
    preferences,
    isLoading,
    isSaving,
    error,
    updateProfile,
    updateAvatar,
    addPhoto,
    deletePhoto,
    setPrimaryPhoto,
    reorderPhotos,
    updatePreferences,
    updateLocation,
    getCurrentLocation,
    getProfileCompletion,
    refresh: fetchProfile,
  }
}
