import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"

const NearbyUsersSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  radius: z.number().min(1).max(100).default(50),
  limit: z.number().min(1).max(50).default(20),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    const params = NearbyUsersSchema.parse({
      latitude: parseFloat(searchParams.get("latitude") || "0"),
      longitude: parseFloat(searchParams.get("longitude") || "0"),
      radius: parseInt(searchParams.get("radius") || "50"),
      limit: parseInt(searchParams.get("limit") || "20"),
    })

    const mockUsers = [
      {
        id: "user1",
        name: "Alex Chen",
        age: 28,
        bio: "Software engineer who loves hiking and photography",
        distance: 2.5,
        interests: ["technology", "outdoors", "photography"],
        avatar: "/api/placeholder/200/200"
      },
      {
        id: "user2", 
        name: "Sarah Johnson",
        age: 25,
        bio: "Yoga instructor and wellness coach",
        distance: 3.8,
        interests: ["yoga", "wellness", "meditation"],
        avatar: "/api/placeholder/200/200"
      }
    ]

    return NextResponse.json({
      success: true,
      data: mockUsers,
      total: mockUsers.length,
      params,
    })
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch nearby users'
      },
      { status: 500 }
    )
  }
}