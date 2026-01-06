import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Next.js 16: Advanced security middleware with rate limiting
export async function middleware(request: NextRequest) {
  const response = NextResponse.next()
  
  // Security headers
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  
  // CSRF protection
  if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
    const origin = request.headers.get('origin')
    const host = request.headers.get('host')
    
    if (origin && host && !origin.includes(host)) {
      return new NextResponse('CSRF detected', { status: 403 })
    }
  }
  
  // Rate limiting for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const forwarded = request.headers.get('x-forwarded-for')
    const ip = forwarded ? forwarded.split(',')[0] : 'unknown'
    const key = `rate-limit:${ip}`
    
    // Simple in-memory rate limiting (production: use Redis)
    const limit = 100 // requests per minute
    const window = 60 * 1000 // 1 minute
    
    const now = Date.now()
    const requests = JSON.parse(request.cookies.get(key)?.value || '[]')
    const validRequests = requests.filter((timestamp: number) => now - timestamp < window)
    
    if (validRequests.length >= limit) {
      return new NextResponse('Rate limit exceeded', { status: 429 })
    }
    
    validRequests.push(now)
    response.cookies.set(key, JSON.stringify(validRequests), { maxAge: 60 })
  }
  
  // Authentication check for protected routes
  if (request.nextUrl.pathname.startsWith('/protected') || 
      request.nextUrl.pathname.startsWith('/settings') ||
      request.nextUrl.pathname.startsWith('/messages')) {
    
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', request.url)
      return NextResponse.redirect(loginUrl)
    }
  }
  
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
