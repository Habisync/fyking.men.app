'use client'

import { useState, useRef } from 'react'
import { useStories, type StoriesGroup } from '@/lib/hooks/use-stories'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import { StoryViewer } from './StoryViewer'

interface StoriesBarProps {
  userId: string
}

export function StoriesBar({ userId }: StoriesBarProps) {
  const { stories, myStories, isUploading, createStory, viewStory } = useStories(userId)
  const [selectedGroupIndex, setSelectedGroupIndex] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 200
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      })
    }
  }

  const handleAddStory = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await createStory(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const openStory = (groupIndex: number) => {
    setSelectedGroupIndex(groupIndex)
  }

  const closeStory = () => {
    setSelectedGroupIndex(null)
  }

  return (
    <>
      <div className="relative py-4">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Scroll buttons */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 hover:bg-background shadow"
          onClick={() => handleScroll('left')}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 hover:bg-background shadow"
          onClick={() => handleScroll('right')}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>

        {/* Stories list */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide px-8"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Add story button */}
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <button
              onClick={handleAddStory}
              disabled={isUploading}
              className="relative"
            >
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground/30 hover:border-primary transition-colors">
                {isUploading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
                ) : (
                  <Plus className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              {myStories.length > 0 && (
                <Avatar className="absolute -bottom-1 -right-1 h-6 w-6 border-2 border-background">
                  <AvatarImage src={stories.find(s => s.userId === userId)?.userAvatar} />
                  <AvatarFallback>Me</AvatarFallback>
                </Avatar>
              )}
            </button>
            <span className="text-xs text-muted-foreground">Your story</span>
          </div>

          {/* Other users' stories */}
          {stories.filter(group => group.userId !== userId).map((group, index) => (
            <StoryAvatar
              key={group.userId}
              group={group}
              onClick={() => openStory(index + (myStories.length > 0 ? 1 : 0))}
            />
          ))}
        </div>
      </div>

      {/* Story viewer */}
      {selectedGroupIndex !== null && (
        <StoryViewer
          storiesGroups={stories}
          initialGroupIndex={selectedGroupIndex}
          onClose={closeStory}
          onView={viewStory}
          currentUserId={userId}
        />
      )}
    </>
  )
}

interface StoryAvatarProps {
  group: StoriesGroup
  onClick: () => void
}

function StoryAvatar({ group, onClick }: StoryAvatarProps) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 flex-shrink-0"
    >
      <div
        className={`p-0.5 rounded-full ${
          group.hasUnviewed
            ? 'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-500'
            : 'bg-muted-foreground/30'
        }`}
      >
        <Avatar className="h-16 w-16 border-2 border-background">
          <AvatarImage src={group.userAvatar} alt={group.userName} />
          <AvatarFallback>{group.userName[0]}</AvatarFallback>
        </Avatar>
      </div>
      <span className="text-xs text-foreground truncate max-w-[68px]">
        {group.userName.split(' ')[0]}
      </span>
    </button>
  )
}
