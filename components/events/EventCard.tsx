'use client'

import { type Event } from '@/lib/hooks/use-events'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Video,
  ChevronRight,
  Check,
} from 'lucide-react'

interface EventCardProps {
  event: Event
  onAttend?: (status: 'going' | 'interested') => void
  onClick?: () => void
  compact?: boolean
}

export function EventCard({ event, onAttend, onClick, compact = false }: EventCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const getEventTypeColor = (type: Event['event_type']) => {
    switch (type) {
      case 'party':
        return 'bg-purple-500'
      case 'speed_dating':
        return 'bg-rose-500'
      case 'activity':
        return 'bg-green-500'
      case 'virtual':
        return 'bg-blue-500'
      default:
        return 'bg-amber-500'
    }
  }

  if (compact) {
    return (
      <Card
        className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
        onClick={onClick}
      >
        <div className="flex">
          {event.cover_image ? (
            <img
              src={event.cover_image}
              alt={event.title}
              className="w-24 h-24 object-cover"
            />
          ) : (
            <div className={`w-24 h-24 ${getEventTypeColor(event.event_type)} flex items-center justify-center`}>
              {event.event_type === 'virtual' ? (
                <Video className="h-8 w-8 text-white" />
              ) : (
                <Calendar className="h-8 w-8 text-white" />
              )}
            </div>
          )}
          
          <div className="flex-1 p-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold line-clamp-1">{event.title}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(event.start_time)} at {formatTime(event.start_time)}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            </div>
            
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="text-xs">
                {event.attendees_count} going
              </Badge>
              {event.user_status === 'going' && (
                <Badge variant="default" className="text-xs bg-green-500">
                  <Check className="h-3 w-3 mr-1" /> Going
                </Badge>
              )}
            </div>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      {/* Cover image */}
      {event.cover_image ? (
        <img
          src={event.cover_image}
          alt={event.title}
          className="w-full h-48 object-cover cursor-pointer"
          onClick={onClick}
        />
      ) : (
        <div
          className={`w-full h-48 ${getEventTypeColor(event.event_type)} flex items-center justify-center cursor-pointer`}
          onClick={onClick}
        >
          {event.event_type === 'virtual' ? (
            <Video className="h-16 w-16 text-white" />
          ) : (
            <Calendar className="h-16 w-16 text-white" />
          )}
        </div>
      )}

      <CardContent className="p-4">
        {/* Event type badge */}
        <div className="flex items-center gap-2 mb-2">
          <Badge className={`${getEventTypeColor(event.event_type)} capitalize`}>
            {event.event_type.replace('_', ' ')}
          </Badge>
          {event.user_status === 'going' && (
            <Badge variant="outline" className="border-green-500 text-green-500">
              <Check className="h-3 w-3 mr-1" /> Going
            </Badge>
          )}
        </div>

        {/* Title */}
        <h3 className="font-bold text-lg mb-2">{event.title}</h3>

        {/* Date and time */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formatDate(event.start_time)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {formatTime(event.start_time)}
          </span>
        </div>

        {/* Location */}
        {(event.location_name || event.virtual_link) && (
          <p className="text-sm text-muted-foreground flex items-center gap-1 mb-3">
            {event.virtual_link ? (
              <>
                <Video className="h-4 w-4" />
                Online Event
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4" />
                {event.location_name}
              </>
            )}
          </p>
        )}

        {/* Description */}
        {event.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {event.description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          {/* Creator and attendees */}
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={event.creator?.avatar_url} />
              <AvatarFallback>{event.creator?.full_name?.[0]}</AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <Users className="h-4 w-4" />
              {event.attendees_count} attending
            </span>
          </div>

          {/* Action buttons */}
          {onAttend && (
            <div className="flex gap-2">
              {event.user_status !== 'going' ? (
                <Button size="sm" onClick={() => onAttend('going')}>
                  I'm Going
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onAttend('interested')}>
                  Change
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
