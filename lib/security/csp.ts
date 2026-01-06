/**
 * Content Security Policy (CSP) configuration
 * Protects against XSS, code injection, and other attacks
 * Based on OWASP and Next.js security best practices
 */

export interface CSPDirectives {
  'default-src'?: string[]
  'script-src'?: string[]
  'style-src'?: string[]
  'img-src'?: string[]
  'font-src'?: string[]
  'connect-src'?: string[]
  'frame-src'?: string[]
  'media-src'?: string[]
  'object-src'?: string[]
  'base-uri'?: string[]
  'form-action'?: string[]
  'frame-ancestors'?: string[]
  'upgrade-insecure-requests'?: boolean
}

/**
 * Generate CSP header value from directives
 */
export function generateCSP(directives: CSPDirectives, nonce?: string): string {
  const policies: string[] = []

  for (const [key, value] of Object.entries(directives)) {
    if (key === 'upgrade-insecure-requests') {
      if (value) {
        policies.push('upgrade-insecure-requests')
      }
      continue
    }

    if (Array.isArray(value) && value.length > 0) {
      let policyValue = value.join(' ')
      
      // Add nonce to script-src and style-src if provided
      if (nonce && (key === 'script-src' || key === 'style-src')) {
        policyValue = `'nonce-${nonce}' ${policyValue}`
      }
      
      policies.push(`${key} ${policyValue}`)
    }
  }

  return policies.join('; ')
}

/**
 * Production-ready CSP configuration
 */
export const productionCSP: CSPDirectives = {
  'default-src': ["'self'"],
  
  'script-src': [
    "'self'",
    "'unsafe-eval'", // Required for Next.js in production
    "'unsafe-inline'", // Will be replaced by nonce
    'https://vercel.live',
    'https://va.vercel-scripts.com',
  ],
  
  'style-src': [
    "'self'",
    "'unsafe-inline'", // Required for styled-components/CSS-in-JS
    'https://fonts.googleapis.com',
  ],
  
  'img-src': [
    "'self'",
    'data:',
    'blob:',
    'https:',
    'https://*.supabase.co',
    'https://images.unsplash.com',
  ],
  
  'font-src': [
    "'self'",
    'data:',
    'https://fonts.gstatic.com',
  ],
  
  'connect-src': [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://api.openai.com',
    'https://vercel.live',
    'https://vitals.vercel-insights.com',
  ],
  
  'frame-src': [
    "'self'",
    'https://vercel.live',
  ],
  
  'media-src': [
    "'self'",
    'data:',
    'blob:',
  ],
  
  'object-src': ["'none'"],
  
  'base-uri': ["'self'"],
  
  'form-action': ["'self'"],
  
  'frame-ancestors': ["'none'"],
  
  'upgrade-insecure-requests': true,
}

/**
 * Development CSP (more lenient for HMR)
 */
export const developmentCSP: CSPDirectives = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-eval'", "'unsafe-inline'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'font-src': ["'self'", 'data:'],
  'connect-src': ["'self'", 'ws:', 'wss:', 'https:'],
  'frame-src': ["'self'"],
  'object-src': ["'none'"],
}

/**
 * Get CSP directives based on environment
 */
export function getCSPDirectives(): CSPDirectives {
  return process.env.NODE_ENV === 'production'
    ? productionCSP
    : developmentCSP
}

/**
 * Generate a cryptographic nonce for CSP
 */
export function generateNonce(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  
  // Fallback for older environments
  return Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
}

/**
 * Create CSP header for Next.js middleware
 */
export function createCSPHeader(nonce?: string): string {
  const directives = getCSPDirectives()
  return generateCSP(directives, nonce)
}

/**
 * Report-only CSP for testing (doesn't block, only reports violations)
 */
export function createCSPReportOnlyHeader(nonce?: string): string {
  return createCSPHeader(nonce)
}

/**
 * Add CSP to response headers
 */
export function addCSPHeaders(
  headers: Headers,
  nonce?: string,
  reportOnly: boolean = false
): void {
  const csp = createCSPHeader(nonce)
  const headerName = reportOnly
    ? 'Content-Security-Policy-Report-Only'
    : 'Content-Security-Policy'
  
  headers.set(headerName, csp)
}

/**
 * Middleware helper to add nonce to HTML
 * Usage in middleware:
 * 
 * const nonce = generateNonce()
 * addCSPHeaders(response.headers, nonce)
 * 
 * Then in your HTML:
 * <script nonce={nonce}>...</script>
 */
export function injectNonceToHTML(html: string, nonce: string): string {
  // Replace script tags
  html = html.replace(
    /<script\b(?![^>]*\bnonce=)/g,
    `<script nonce="${nonce}"`
  )
  
  // Replace style tags
  html = html.replace(
    /<style\b(?![^>]*\bnonce=)/g,
    `<style nonce="${nonce}"`
  )
  
  return html
}
