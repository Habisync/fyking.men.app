'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadStory, compressImage } from '@/lib/supabase/storage'

export interface Story {
  id: string
  user_id: string
  media_url: string
  media_type: 'image' | 'video'
  thumbnail_url?: string
  caption?: string
  duration: number
  views_count: number
  expires_at: string
  created_at: string
  user?: {
    id: string
    full_name: string
    avatar_url: string
  }
  has_viewed?: boolean
}

export interface StoriesGroup {
  userId: string
  userName: string
  userAvatar: string
  stories: Story[]
  hasUnviewed: boolean
}

export function useStories(currentUserId: string) {
  const supabase = createClient()
  const [stories, setStories] = useState<StoriesGroup[]>([])
  const [myStories, setMyStories] = useState<Story[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch stories from matches and followed users
  const fetchStories = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Get all active stories with user info
      const { data, error: fetchError } = await supabase
        .from('user_stories')
        .select(`
          *,
          user:profiles!user_id(id, full_name, avatar_url)
        `)
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      // Get viewed stories
      const { data: viewedData } = await supabase
        .from('story_views')
        .select('story_id')
        .eq('viewer_id', currentUserId)

      const viewedIds = new Set(viewedData?.map(v => v.story_id) || [])

      // Group by user
      const groupedStories = (data || []).reduce<Record<string, StoriesGroup>>((acc, story) => {
        const userId = story.user_id
        const hasViewed = viewedIds.has(story.id)

        if (!acc[userId]) {
          acc[userId] = {
            userId,
            userName: story.user?.full_name || 'Unknown',
            userAvatar: story.user?.avatar_url || '',
            stories: [],
            hasUnviewed: false,
          }
        }

        acc[userId].stories.push({
          ...story,
          has_viewed: hasViewed,
        })

        if (!hasViewed) {
          acc[userId].hasUnviewed = true
        }

        return acc
      }, {})

      // Sort: current user first, then unviewed, then by latest story
      const sortedGroups = Object.values(groupedStories).sort((a, b) => {
        if (a.userId === currentUserId) return -1
        if (b.userId === currentUserId) return 1
        if (a.hasUnviewed !== b.hasUnviewed) {
          return a.hasUnviewed ? -1 : 1
        }
        return 0
      })

      setStories(sortedGroups)
      setMyStories(groupedStories[currentUserId]?.stories || [])
    } catch (err: any) {
      setError(err.message || 'Failed to fetch stories')
    } finally {
      setIsLoading(false)
    }
  }, [currentUserId])

  // Initial fetch
  useEffect(() => {
    if (currentUserId) {
      fetchStories()
    }
  }, [currentUserId, fetchStories])

  // Create new story
  const createStory = useCallback(async (
    file: File,
    options?: { caption?: string; duration?: number }
  ) => {
    setIsUploading(true)
    setError(null)

    try {
      // Compress if image
      let uploadFile = file
      if (file.type.startsWith('image/')) {
        uploadFile = await compressImage(file, 1080, 0.9)
      }

      // Upload to storage
      const { url, error: uploadError } = await uploadStory(currentUserId, uploadFile)
      if (uploadError) throw new Error(uploadError)

      // Create story record
      const { data, error: insertError } = await supabase
        .from('user_stories')
        .insert({
          user_id: currentUserId,
          media_url: url,
          media_type: file.type.startsWith('video/') ? 'video' : 'image',
          caption: options?.caption,
          duration: options?.duration || 5,
        })
        .select()
        .single()

      if (insertError) throw insertError

      // Refresh stories
      await fetchStories()

      return data
    } catch (err: any) {
      setError(err.message || 'Failed to create story')
      return null
    } finally {
      setIsUploading(false)
    }
  }, [currentUserId, fetchStories])

  // Mark story as viewed
  const viewStory = useCallback(async (storyId: string) => {
    try {
      // Record view
      await supabase
        .from('story_views')
        .upsert({
          story_id: storyId,
          viewer_id: currentUserId,
        })

      // Increment view count
      await supabase.rpc('increment_story_views', { story_id: storyId })

      // Update local state
      setStories(prev => prev.map(group => ({
        ...group,
        stories: group.stories.map(s =>
          s.id === storyId ? { ...s, has_viewed: true, views_count: s.views_count + 1 } : s
        ),
        hasUnviewed: group.stories.some(s => s.id !== storyId && !s.has_viewed),
      })))
    } catch (err) {
      console.error('Failed to record view:', err)
    }
  }, [currentUserId])

  // Delete story
  const deleteStory = useCallback(async (storyId: string) => {
    try {
      const { error } = await supabase
        .from('user_stories')
        .delete()
        .eq('id', storyId)
        .eq('user_id', currentUserId)

      if (error) throw error

      // Update local state
      setStories(prev => prev.map(group => ({
        ...group,
        stories: group.stories.filter(s => s.id !== storyId),
      })).filter(group => group.stories.length > 0))

      setMyStories(prev => prev.filter(s => s.id !== storyId))

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to delete story')
      return false
    }
  }, [currentUserId])

  // Get story viewers
  const getStoryViewers = useCallback(async (storyId: string) => {
    try {
      const { data, error } = await supabase
        .from('story_views')
        .select(`
          viewed_at,
          viewer:profiles!viewer_id(id, full_name, avatar_url)
        `)
        .eq('story_id', storyId)
        .order('viewed_at', { ascending: false })

      if (error) throw error
      return data || []
    } catch (err: any) {
      console.error('Failed to get viewers:', err)
      return []
    }
  }, [])

  return {
    stories,
    myStories,
    isLoading,
    isUploading,
    error,
    createStory,
    viewStory,
    deleteStory,
    getStoryViewers,
    refresh: fetchStories,
  }
}
