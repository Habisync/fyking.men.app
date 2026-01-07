'use client'

import { useState, useCallback } from 'react'
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion'
import { ProfileCard, type ProfileData } from '@/components/profile/ProfileCard'
import { Heart, X, Star, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SwipeCardsProps {
  profiles: ProfileData[]
  onLike: (profileId: string, isSuperLike?: boolean) => void
  onPass: (profileId: string) => void
  onUndo?: () => void
  canUndo?: boolean
  isLoading?: boolean
}

export function SwipeCards({
  profiles,
  onLike,
  onPass,
  onUndo,
  canUndo = false,
  isLoading = false,
}: SwipeCardsProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'up' | null>(null)

  const currentProfile = profiles[currentIndex]
  const nextProfile = profiles[currentIndex + 1]

  const handleSwipe = useCallback((direction: 'left' | 'right' | 'up') => {
    if (!currentProfile) return

    setExitDirection(direction)

    setTimeout(() => {
      if (direction === 'right') {
        onLike(currentProfile.id)
      } else if (direction === 'up') {
        onLike(currentProfile.id, true) // Super like
      } else {
        onPass(currentProfile.id)
      }
      setCurrentIndex((prev) => prev + 1)
      setExitDirection(null)
    }, 300)
  }, [currentProfile, onLike, onPass])

  const handleLike = () => handleSwipe('right')
  const handlePass = () => handleSwipe('left')
  const handleSuperLike = () => handleSwipe('up')

  const handleUndo = () => {
    if (currentIndex > 0 && onUndo) {
      onUndo()
      setCurrentIndex((prev) => prev - 1)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  if (!currentProfile) {
    return (
      <div className="flex flex-col items-center justify-center h-[600px] text-center px-4">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
          <Heart className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-bold mb-2">No more profiles</h3>
        <p className="text-muted-foreground">
          Check back later for more people near you
        </p>
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Cards stack */}
      <div className="relative h-[600px] w-full max-w-md mx-auto">
        <AnimatePresence>
          {/* Next card (behind) */}
          {nextProfile && (
            <motion.div
              key={nextProfile.id + '-next'}
              className="absolute inset-0"
              initial={{ scale: 0.95, opacity: 0.5 }}
              animate={{ scale: 0.95, opacity: 0.5 }}
            >
              <ProfileCard profile={nextProfile} showActions={false} />
            </motion.div>
          )}

          {/* Current card */}
          <SwipeableCard
            key={currentProfile.id}
            profile={currentProfile}
            onSwipe={handleSwipe}
            exitDirection={exitDirection}
          />
        </AnimatePresence>
      </div>

      {/* Action buttons */}
      <div className="flex justify-center gap-4 mt-6">
        {canUndo && (
          <Button
            onClick={handleUndo}
            variant="outline"
            size="icon"
            className="h-12 w-12 rounded-full"
            disabled={currentIndex === 0}
          >
            <RotateCcw className="h-5 w-5" />
          </Button>
        )}

        <Button
          onClick={handlePass}
          variant="outline"
          size="icon"
          className="h-14 w-14 rounded-full border-2 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
        >
          <X className="h-7 w-7" />
        </Button>

        <Button
          onClick={handleSuperLike}
          variant="outline"
          size="icon"
          className="h-12 w-12 rounded-full border-2 border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white"
        >
          <Star className="h-6 w-6" />
        </Button>

        <Button
          onClick={handleLike}
          size="icon"
          className="h-14 w-14 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white"
        >
          <Heart className="h-7 w-7" />
        </Button>
      </div>
    </div>
  )
}

interface SwipeableCardProps {
  profile: ProfileData
  onSwipe: (direction: 'left' | 'right' | 'up') => void
  exitDirection: 'left' | 'right' | 'up' | null
}

function SwipeableCard({ profile, onSwipe, exitDirection }: SwipeableCardProps) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  
  const rotate = useTransform(x, [-300, 300], [-30, 30])
  const likeOpacity = useTransform(x, [0, 100], [0, 1])
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0])
  const superLikeOpacity = useTransform(y, [-100, 0], [1, 0])

  const handleDragEnd = (_: any, info: { offset: { x: number; y: number }; velocity: { x: number; y: number } }) => {
    const swipeThreshold = 100
    const velocityThreshold = 500

    const isSwipeRight = info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold
    const isSwipeLeft = info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold
    const isSwipeUp = info.offset.y < -swipeThreshold || info.velocity.y < -velocityThreshold

    if (isSwipeUp) {
      onSwipe('up')
    } else if (isSwipeRight) {
      onSwipe('right')
    } else if (isSwipeLeft) {
      onSwipe('left')
    }
  }

  const exitAnimation = exitDirection
    ? {
        x: exitDirection === 'left' ? -500 : exitDirection === 'right' ? 500 : 0,
        y: exitDirection === 'up' ? -500 : 0,
        opacity: 0,
        transition: { duration: 0.3 },
      }
    : {}

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      style={{ x, y, rotate }}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={1}
      onDragEnd={handleDragEnd}
      animate={exitAnimation}
    >
      {/* Like overlay */}
      <motion.div
        className="absolute inset-4 z-10 flex items-center justify-center pointer-events-none"
        style={{ opacity: likeOpacity }}
      >
        <div className="bg-green-500/90 text-white px-6 py-3 rounded-lg border-4 border-green-600 rotate-[-20deg]">
          <span className="text-3xl font-bold">LIKE</span>
        </div>
      </motion.div>

      {/* Nope overlay */}
      <motion.div
        className="absolute inset-4 z-10 flex items-center justify-center pointer-events-none"
        style={{ opacity: nopeOpacity }}
      >
        <div className="bg-red-500/90 text-white px-6 py-3 rounded-lg border-4 border-red-600 rotate-[20deg]">
          <span className="text-3xl font-bold">NOPE</span>
        </div>
      </motion.div>

      {/* Super like overlay */}
      <motion.div
        className="absolute inset-4 z-10 flex items-center justify-center pointer-events-none"
        style={{ opacity: superLikeOpacity }}
      >
        <div className="bg-blue-500/90 text-white px-6 py-3 rounded-lg border-4 border-blue-600">
          <span className="text-3xl font-bold">SUPER LIKE</span>
        </div>
      </motion.div>

      <ProfileCard profile={profile} showActions={false} />
    </motion.div>
  )
}
