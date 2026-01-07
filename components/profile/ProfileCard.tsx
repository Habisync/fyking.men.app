'use client'

import { useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  MapPin,
  Briefcase,
  GraduationCap,
  Heart,
  X,
  Star,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Verified,
  Sparkles,
} from 'lucide-react'

export interface ProfileData {
  id: string
  full_name: string
  bio?: string
  avatar_url?: string
  location?: string
  age?: number
  occupation?: string
  education?: string
  interests?: string[]
  distance_miles?: number
  compatibility?: number
  is_verified?: boolean
  is_online?: boolean
  photos?: { url: string; is_primary: boolean }[]
}

interface ProfileCardProps {
  profile: ProfileData
  onLike?: () => void
  onPass?: () => void
  onSuperLike?: () => void
  onMessage?: () => void
  showActions?: boolean
  compact?: boolean
}

export function ProfileCard({
  profile,
  onLike,
  onPass,
  onSuperLike,
  onMessage,
  showActions = true,
  compact = false,
}: ProfileCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0)
  
  const photos = profile.photos?.length
    ? profile.photos
    : [{ url: profile.avatar_url || '', is_primary: true }]

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length)
  }

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
  }

  if (compact) {
    return (
      <Card className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow">
        <div className="relative aspect-[3/4]">
          <img
            src={photos[0]?.url || '/placeholder-avatar.png'}
            alt={profile.full_name}
            className="w-full h-full object-cover"
          />
          {profile.is_online && (
            <div className="absolute top-3 right-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          )}
          {profile.is_verified && (
            <div className="absolute top-3 left-3">
              <Verified className="h-5 w-5 text-blue-500 fill-blue-500" />
            </div>
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white">
                {profile.full_name.split(' ')[0]}, {profile.age}
              </h3>
            </div>
            {profile.location && (
              <p className="text-white/80 text-sm flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {profile.distance_miles ? `${Math.round(profile.distance_miles)} mi` : profile.location}
              </p>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden max-w-md mx-auto">
      {/* Photo gallery */}
      <div className="relative aspect-[3/4]">
        <img
          src={photos[currentPhotoIndex]?.url || '/placeholder-avatar.png'}
          alt={profile.full_name}
          className="w-full h-full object-cover"
        />

        {/* Photo navigation */}
        {photos.length > 1 && (
          <>
            {/* Photo indicators */}
            <div className="absolute top-3 left-3 right-3 flex gap-1">
              {photos.map((_, idx) => (
                <div
                  key={idx}
                  className={`flex-1 h-1 rounded-full ${
                    idx === currentPhotoIndex ? 'bg-white' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>

            {/* Navigation buttons */}
            <button
              onClick={prevPhoto}
              className="absolute left-0 top-0 bottom-0 w-1/3 opacity-0"
            />
            <button
              onClick={nextPhoto}
              className="absolute right-0 top-0 bottom-0 w-1/3 opacity-0"
            />
          </>
        )}

        {/* Status badges */}
        <div className="absolute top-12 left-3 flex flex-col gap-2">
          {profile.is_verified && (
            <Badge className="bg-blue-500 hover:bg-blue-600">
              <Verified className="h-3 w-3 mr-1" /> Verified
            </Badge>
          )}
          {profile.is_online && (
            <Badge className="bg-green-500 hover:bg-green-600">Online</Badge>
          )}
          {profile.compatibility && profile.compatibility >= 80 && (
            <Badge className="bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600">
              <Sparkles className="h-3 w-3 mr-1" /> {profile.compatibility}% Match
            </Badge>
          )}
        </div>

        {/* Profile info overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 pt-16">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-2xl font-bold text-white">
              {profile.full_name}, {profile.age}
            </h2>
          </div>

          {profile.location && (
            <p className="text-white/90 text-sm flex items-center gap-1 mb-2">
              <MapPin className="h-4 w-4" />
              {profile.distance_miles
                ? `${Math.round(profile.distance_miles)} miles away`
                : profile.location}
            </p>
          )}

          {profile.occupation && (
            <p className="text-white/80 text-sm flex items-center gap-1">
              <Briefcase className="h-4 w-4" />
              {profile.occupation}
            </p>
          )}

          {profile.education && (
            <p className="text-white/80 text-sm flex items-center gap-1">
              <GraduationCap className="h-4 w-4" />
              {profile.education}
            </p>
          )}
        </div>
      </div>

      {/* Bio and interests */}
      <CardContent className="p-4 space-y-4">
        {profile.bio && (
          <p className="text-sm text-muted-foreground">{profile.bio}</p>
        )}

        {profile.interests && profile.interests.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((interest) => (
              <Badge key={interest} variant="secondary">
                {interest}
              </Badge>
            ))}
          </div>
        )}

        {/* Action buttons */}
        {showActions && (
          <div className="flex justify-center gap-4 pt-4">
            <Button
              onClick={onPass}
              variant="outline"
              size="icon"
              className="h-14 w-14 rounded-full border-2 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
            >
              <X className="h-7 w-7" />
            </Button>

            <Button
              onClick={onSuperLike}
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full border-2 border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white"
            >
              <Star className="h-6 w-6" />
            </Button>

            <Button
              onClick={onLike}
              size="icon"
              className="h-14 w-14 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white"
            >
              <Heart className="h-7 w-7" />
            </Button>

            {onMessage && (
              <Button
                onClick={onMessage}
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-full border-2 border-purple-500 text-purple-500 hover:bg-purple-500 hover:text-white"
              >
                <MessageCircle className="h-6 w-6" />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
