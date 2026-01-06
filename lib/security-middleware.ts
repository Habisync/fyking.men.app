import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Rate limiting configuration
const RATE_LIMIT = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100, // Limit each IP to 100 requests per windowMs
  authMaxRequests: 10, // Stricter limit for auth endpoints
};

// CSRF protection configuration
const CSRF_SECRET = process.env.CSRF_SECRET || 'default-secret-change-in-production';

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  
  return realIP || 
         (forwarded ? forwarded.split(',')[0] : null) || 
         'unknown';
}

function _generateCSRFToken(): string {
  return Array.from({ length: 32 }, () => 
    Math.random().toString(36).charAt(2)
  ).join('');
}

export async function securityMiddleware(request: NextRequest) {
  const clientIP = getClientIP(request);
  const now = Date.now();
  const pathname = request.nextUrl.pathname;

  // Rate limiting
  const isAuthEndpoint = pathname.startsWith('/api/auth') || pathname.startsWith('/auth');
  const maxRequests = isAuthEndpoint ? RATE_LIMIT.authMaxRequests : RATE_LIMIT.maxRequests;
  
  const clientData = rateLimitStore.get(clientIP);
  
  if (clientData) {
    if (now > clientData.resetTime) {
      // Reset window
      rateLimitStore.set(clientIP, { count: 1, resetTime: now + RATE_LIMIT.windowMs });
    } else if (clientData.count >= maxRequests) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      );
    } else {
      clientData.count++;
    }
  } else {
    rateLimitStore.set(clientIP, { count: 1, resetTime: now + RATE_LIMIT.windowMs });
  }

  // CSRF protection for state-changing requests
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    
    // Validate origin
    if (origin && host && !origin.includes(host)) {
      return NextResponse.json(
        { error: 'Invalid origin' },
        { status: 403 }
      );
    }

    // Check CSRF token for API requests
    if (pathname.startsWith('/api/') && !pathname.startsWith('/api/auth')) {
      const csrfToken = request.headers.get('x-csrf-token');
      const cookies = request.headers.get('cookie') || '';
      const sessionToken = cookies.match(/csrf-token=([^;]+)/)?.[1];

      if (!csrfToken || csrfToken !== sessionToken) {
        return NextResponse.json(
          { error: 'Invalid CSRF token' },
          { status: 403 }
        );
      }
    }
  }

  // Security headers
  const response = NextResponse.next();
  
  // Generate CSRF token for the response
  const newCsrfToken = _generateCSRFToken();
  response.headers.set('Set-Cookie', `csrf-token=${newCsrfToken}; HttpOnly; Secure; SameSite=Strict; Path=/`);
  
  // Content Security Policy
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';"
  );
  
  // Other security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // HSTS (only in production)
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return response;
}

// CSRF token generation endpoint
export async function getCSRFToken() {
  const token = _generateCSRFToken();
  
  return NextResponse.json({
    csrfToken: token,
    expiresAt: Date.now() + RATE_LIMIT.windowMs
  });
}
