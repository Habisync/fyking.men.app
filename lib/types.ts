// Re-export types from database
export * from '../types/database';

// Additional component types
export interface Conversation {
  id: string;
  participants: any[];
  lastMessageAt?: string;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
  user?: any;
  lastMessage?: string;
  timestamp?: string;
  unreadCount?: number;
}

export interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  avatar?: string;
  bio?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  isOnline?: boolean;
  lastSeen?: string;
  createdAt?: string;
  updatedAt?: string;
  metadata?: {
    isOnline?: boolean;
  };
  full_name?: string;
  avatar_url?: string;
  preferences?: {
    location?: string;
    ageRange?: number;
    interests?: string[];
  };
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  latitude: number;
  longitude: number;
  address?: string;
  startTime: string;
  endTime: string;
  maxAttendees?: number;
  currentCount?: number;
  price?: number;
  currency?: string;
  organizerId: string;
  organizer?: User;
  imageUrl?: string;
  tags?: string[];
  isPublic?: boolean;
  requiresApproval?: boolean;
  createdAt?: string;
  updatedAt?: string;
  attendees?: any[];
  // Additional component properties
  date?: string;
  time?: string;
  isGoing?: boolean;
}
