// Mock data for development and testing
export interface MockUser {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  bio: string;
  location: string;
  interests: string[];
  is_online: boolean;
  last_seen: string;
  age: number;
  gender: string;
  distance?: number;
  compatibility_score?: number;
}

export interface MockEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  image: string;
  category: string;
  attendees: number;
  maxAttendees: number;
  price: number | null;
  host: {
    id: string;
    name: string;
    avatar: string;
  };
  tags: string[];
}

export interface MockConversation {
  id: string;
  participants: MockUser[];
  lastMessage: {
    content: string;
    timestamp: string;
    senderId: string;
  };
  unreadCount: number;
}

// Sample users
export const mockUsers: MockUser[] = [
  {
    id: "user-1",
    name: "Alex Johnson",
    username: "alexj",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
    bio: "Tech enthusiast and coffee lover. Always exploring new ideas.",
    location: "San Francisco, CA",
    interests: ["Technology", "Coffee", "Hiking", "Photography"],
    is_online: true,
    last_seen: new Date().toISOString(),
    age: 28,
    gender: "male",
    distance: 2.5,
    compatibility_score: 92,
  },
  {
    id: "user-2",
    name: "Sarah Chen",
    username: "sarahc",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    bio: "Digital artist and yoga instructor. Finding balance in creativity.",
    location: "Los Angeles, CA",
    interests: ["Art", "Yoga", "Music", "Travel"],
    is_online: true,
    last_seen: new Date().toISOString(),
    age: 26,
    gender: "female",
    distance: 5.0,
    compatibility_score: 88,
  },
  {
    id: "user-3",
    name: "Mike Peters",
    username: "mikep",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    bio: "Fitness coach and nutrition expert. Helping others achieve their best.",
    location: "Austin, TX",
    interests: ["Fitness", "Nutrition", "Sports", "Cooking"],
    is_online: false,
    last_seen: new Date(Date.now() - 3600000).toISOString(),
    age: 32,
    gender: "male",
    distance: 12.0,
    compatibility_score: 75,
  },
  {
    id: "user-4",
    name: "Emma Wilson",
    username: "emmaw",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
    bio: "Book lover and aspiring writer. Stories are my passion.",
    location: "New York, NY",
    interests: ["Reading", "Writing", "Literature", "Philosophy"],
    is_online: true,
    last_seen: new Date().toISOString(),
    age: 24,
    gender: "female",
    distance: 8.0,
    compatibility_score: 95,
  },
  {
    id: "user-5",
    name: "James Lee",
    username: "jamesl",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
    bio: "Entrepreneur and investor. Building the future one startup at a time.",
    location: "Seattle, WA",
    interests: ["Business", "Investing", "Technology", "Golf"],
    is_online: false,
    last_seen: new Date(Date.now() - 7200000).toISOString(),
    age: 35,
    gender: "male",
    distance: 3.5,
    compatibility_score: 82,
  },
];

// Sample events
export const mockEvents: MockEvent[] = [
  {
    id: "event-1",
    title: "Tech Meetup: AI & Machine Learning",
    description: "Join us for an evening of discussions about the latest in AI and ML technologies. Network with industry professionals and learn about cutting-edge developments.",
    date: "2025-01-20",
    time: "18:00",
    location: "Tech Hub, San Francisco",
    image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&q=80",
    category: "Technology",
    attendees: 45,
    maxAttendees: 100,
    price: null,
    host: {
      id: "user-1",
      name: "Alex Johnson",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
    },
    tags: ["AI", "Machine Learning", "Networking", "Tech"],
  },
  {
    id: "event-2",
    title: "Sunset Yoga in the Park",
    description: "Relax and unwind with a peaceful sunset yoga session. All levels welcome. Bring your own mat and water.",
    date: "2025-01-22",
    time: "17:30",
    location: "Golden Gate Park, SF",
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
    category: "Wellness",
    attendees: 28,
    maxAttendees: 50,
    price: 15,
    host: {
      id: "user-2",
      name: "Sarah Chen",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    },
    tags: ["Yoga", "Wellness", "Outdoors", "Fitness"],
  },
  {
    id: "event-3",
    title: "Book Club: Contemporary Fiction",
    description: "This month we're reading 'Project Hail Mary' by Andy Weir. Join our discussion over coffee and pastries.",
    date: "2025-01-25",
    time: "14:00",
    location: "The Literary Cafe, Brooklyn",
    image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=800&q=80",
    category: "Social",
    attendees: 12,
    maxAttendees: 20,
    price: 10,
    host: {
      id: "user-4",
      name: "Emma Wilson",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80",
    },
    tags: ["Books", "Discussion", "Coffee", "Social"],
  },
  {
    id: "event-4",
    title: "Startup Pitch Night",
    description: "Watch emerging startups pitch their ideas to a panel of investors. Networking session follows.",
    date: "2025-01-28",
    time: "19:00",
    location: "Innovation Center, Seattle",
    image: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800&q=80",
    category: "Business",
    attendees: 78,
    maxAttendees: 150,
    price: 25,
    host: {
      id: "user-5",
      name: "James Lee",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&q=80",
    },
    tags: ["Startups", "Investing", "Networking", "Entrepreneurship"],
  },
  {
    id: "event-5",
    title: "HIIT Workout Challenge",
    description: "Push your limits with an intense HIIT session. Suitable for intermediate to advanced fitness levels.",
    date: "2025-01-30",
    time: "07:00",
    location: "FitZone Gym, Austin",
    image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80",
    category: "Fitness",
    attendees: 22,
    maxAttendees: 30,
    price: 20,
    host: {
      id: "user-3",
      name: "Mike Peters",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80",
    },
    tags: ["HIIT", "Workout", "Fitness", "Challenge"],
  },
];

// Sample conversations
export const mockConversations: MockConversation[] = [
  {
    id: "conv-1",
    participants: [mockUsers[0], mockUsers[1]],
    lastMessage: {
      content: "That sounds great! Looking forward to it.",
      timestamp: new Date(Date.now() - 300000).toISOString(),
      senderId: mockUsers[1].id,
    },
    unreadCount: 2,
  },
  {
    id: "conv-2",
    participants: [mockUsers[0], mockUsers[3]],
    lastMessage: {
      content: "Have you read the new chapter yet?",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      senderId: mockUsers[3].id,
    },
    unreadCount: 0,
  },
  {
    id: "conv-3",
    participants: [mockUsers[0], mockUsers[4]],
    lastMessage: {
      content: "Let's schedule that meeting for next week.",
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      senderId: mockUsers[0].id,
    },
    unreadCount: 1,
  },
];

// Helper functions
export function getMockUser(id: string): MockUser | undefined {
  return mockUsers.find((user) => user.id === id);
}

export function getMockEvent(id: string): MockEvent | undefined {
  return mockEvents.find((event) => event.id === id);
}

export function getMockConversation(id: string): MockConversation | undefined {
  return mockConversations.find((conv) => conv.id === id);
}

export function getRandomUsers(count: number): MockUser[] {
  const shuffled = [...mockUsers].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getRandomEvents(count: number): MockEvent[] {
  const shuffled = [...mockEvents].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
