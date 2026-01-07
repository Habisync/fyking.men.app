'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { type Story, type StoriesGroup } from '@/lib/hooks/use-stories'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { X, ChevronLeft, ChevronRight, Pause, Play, Send, Heart } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface StoryViewerProps {
  storiesGroups: StoriesGroup[]
  initialGroupIndex: number
  initialStoryIndex?: number
  onClose: () => void
  onView: (storyId: string) => void
  currentUserId: string
}

export function StoryViewer({
  storiesGroups,
  initialGroupIndex,
  initialStoryIndex = 0,
  onClose,
  onView,
  currentUserId,
}: StoryViewerProps) {
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex)
  const [storyIndex, setStoryIndex] = useState(initialStoryIndex)
  const [isPaused, setIsPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [replyText, setReplyText] = useState('')
  
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const progressRef = useRef<NodeJS.Timeout | null>(null)

  const currentGroup = storiesGroups[groupIndex]
  const currentStory = currentGroup?.stories[storyIndex]
  const storyDuration = (currentStory?.duration || 5) * 1000

  // Mark story as viewed
  useEffect(() => {
    if (currentStory && !currentStory.has_viewed) {
      onView(currentStory.id)
    }
  }, [currentStory, onView])

  // Progress animation
  useEffect(() => {
    if (isPaused || !currentStory) return

    setProgress(0)
    const startTime = Date.now()
    
    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime
      const newProgress = Math.min((elapsed / storyDuration) * 100, 100)
      setProgress(newProgress)
    }, 50)

    timerRef.current = setTimeout(() => {
      goToNext()
    }, storyDuration)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (progressRef.current) clearInterval(progressRef.current)
    }
  }, [groupIndex, storyIndex, isPaused, storyDuration])

  const goToNext = useCallback(() => {
    if (!currentGroup) return

    if (storyIndex < currentGroup.stories.length - 1) {
      // Next story in current group
      setStoryIndex(prev => prev + 1)
    } else if (groupIndex < storiesGroups.length - 1) {
      // Next group
      setGroupIndex(prev => prev + 1)
      setStoryIndex(0)
    } else {
      // End of all stories
      onClose()
    }
  }, [currentGroup, storyIndex, groupIndex, storiesGroups.length, onClose])

  const goToPrevious = useCallback(() => {
    if (storyIndex > 0) {
      // Previous story in current group
      setStoryIndex(prev => prev - 1)
    } else if (groupIndex > 0) {
      // Previous group
      const prevGroupIndex = groupIndex - 1
      setGroupIndex(prevGroupIndex)
      setStoryIndex(storiesGroups[prevGroupIndex].stories.length - 1)
    }
  }, [storyIndex, groupIndex, storiesGroups])

  const handleTap = useCallback((e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const width = rect.width

    if (x < width / 3) {
      goToPrevious()
    } else if (x > (width * 2) / 3) {
      goToNext()
    } else {
      setIsPaused(prev => !prev)
    }
  }, [goToPrevious, goToNext])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowLeft':
        goToPrevious()
        break
      case 'ArrowRight':
        goToNext()
        break
      case ' ':
        e.preventDefault()
        setIsPaused(prev => !prev)
        break
      case 'Escape':
        onClose()
        break
    }
  }, [goToPrevious, goToNext, onClose])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleReply = () => {
    if (!replyText.trim() || !currentStory) return
    // TODO: Implement reply functionality
    console.log('Reply to story:', currentStory.id, replyText)
    setReplyText('')
  }

  if (!currentGroup || !currentStory) return null

  const isOwnStory = currentStory.user_id === currentUserId

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      {/* Navigation areas */}
      <div
        className="absolute inset-0 flex cursor-pointer"
        onClick={handleTap}
      >
        <div className="w-1/3 h-full" />
        <div className="w-1/3 h-full" />
        <div className="w-1/3 h-full" />
      </div>

      {/* Story content */}
      <div className="relative w-full max-w-lg h-full max-h-[90vh] mx-auto">
        {/* Progress bars */}
        <div className="absolute top-4 left-4 right-4 flex gap-1 z-20">
          {currentGroup.stories.map((story, idx) => (
            <div
              key={story.id}
              className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-white transition-all duration-100"
                style={{
                  width:
                    idx < storyIndex
                      ? '100%'
                      : idx === storyIndex
                      ? `${progress}%`
                      : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-white">
              <AvatarImage src={currentGroup.userAvatar} />
              <AvatarFallback>{currentGroup.userName[0]}</AvatarFallback>
            </Avatar>
            <div className="text-white">
              <p className="font-semibold text-sm">{currentGroup.userName}</p>
              <p className="text-xs text-white/70">
                {formatStoryTime(currentStory.created_at)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
              onClick={() => setIsPaused(prev => !prev)}
            >
              {isPaused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Story media */}
        <div className="absolute inset-0 flex items-center justify-center">
          {currentStory.media_type === 'video' ? (
            <video
              src={currentStory.media_url}
              className="max-w-full max-h-full object-contain"
              autoPlay
              muted={false}
              playsInline
            />
          ) : (
            <img
              src={currentStory.media_url}
              alt={currentStory.caption || 'Story'}
              className="max-w-full max-h-full object-contain"
            />
          )}
        </div>

        {/* Caption */}
        {currentStory.caption && (
          <div className="absolute bottom-24 left-4 right-4 z-20">
            <p className="text-white text-center bg-black/50 rounded-lg px-4 py-2">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Reply/Reactions (for others' stories) */}
        {!isOwnStory && (
          <div className="absolute bottom-4 left-4 right-4 z-20 flex gap-2">
            <Input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply to story..."
              className="flex-1 bg-white/20 border-white/30 text-white placeholder:text-white/50"
              onKeyDown={(e) => e.key === 'Enter' && handleReply()}
            />
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
            >
              <Heart className="h-6 w-6" />
            </Button>
            <Button
              onClick={handleReply}
              disabled={!replyText.trim()}
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
            >
              <Send className="h-6 w-6" />
            </Button>
          </div>
        )}

        {/* Views count (for own stories) */}
        {isOwnStory && (
          <div className="absolute bottom-4 left-4 right-4 z-20">
            <Button
              variant="ghost"
              className="w-full text-white hover:bg-white/20"
            >
              <span className="text-sm">{currentStory.views_count} views</span>
            </Button>
          </div>
        )}

        {/* Navigation arrows */}
        {(groupIndex > 0 || storyIndex > 0) && (
          <button
            onClick={goToPrevious}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 text-white hover:bg-black/50"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {(groupIndex < storiesGroups.length - 1 || storyIndex < currentGroup.stories.length - 1) && (
          <button
            onClick={goToNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 text-white hover:bg-black/50"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  )
}

function formatStoryTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60))
    return `${diffMins}m ago`
  } else if (diffHours < 24) {
    return `${diffHours}h ago`
  } else {
    return date.toLocaleDateString()
  }
}
