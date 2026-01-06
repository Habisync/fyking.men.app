/**
 * Input sanitization and XSS protection
 * Prevents malicious code injection
 */

/**
 * Sanitize HTML string to prevent XSS attacks
 * Removes dangerous tags and attributes
 */
export function sanitizeHtml(input: string): string {
  if (!input) return ''

  // Remove script tags and their content
  let sanitized = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')

  // Remove event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
  sanitized = sanitized.replace(/on\w+\s*=\s*[^\s>]*/gi, '')

  // Remove javascript: protocol
  sanitized = sanitized.replace(/javascript:/gi, '')

  // Remove data: URIs (potential XSS vector)
  sanitized = sanitized.replace(/data:text\/html/gi, '')

  // Remove dangerous tags
  const dangerousTags = [
    'iframe',
    'object',
    'embed',
    'link',
    'style',
    'meta',
    'base',
  ]

  dangerousTags.forEach((tag) => {
    const regex = new RegExp(`<${tag}\\b[^<]*(?:(?!<\\/${tag}>)<[^<]*)*<\\/${tag}>`, 'gi')
    sanitized = sanitized.replace(regex, '')
    sanitized = sanitized.replace(new RegExp(`<${tag}[^>]*>`, 'gi'), '')
  })

  return sanitized
}

/**
 * Escape HTML entities
 */
export function escapeHtml(input: string): string {
  if (!input) return ''

  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  }

  return input.replace(/[&<>"'/]/g, (char) => map[char] || char)
}

/**
 * Unescape HTML entities
 */
export function unescapeHtml(input: string): string {
  if (!input) return ''

  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#x27;': "'",
    '&#x2F;': '/',
  }

  return input.replace(/&(?:amp|lt|gt|quot|#x27|#x2F);/g, (entity) => map[entity] || entity)
}

/**
 * Sanitize user input for database queries
 * Prevents SQL injection (although parameterized queries are better)
 */
export function sanitizeSqlInput(input: string): string {
  if (!input) return ''

  // Remove SQL comments
  let sanitized = input.replace(/--.*$/gm, '')
  sanitized = sanitized.replace(/\/\*[\s\S]*?\*\//g, '')

  // Escape single quotes
  sanitized = sanitized.replace(/'/g, "''")

  return sanitized.trim()
}

/**
 * Validate and sanitize email address
 */
export function sanitizeEmail(email: string): string {
  if (!email) return ''

  // Convert to lowercase and trim
  let sanitized = email.toLowerCase().trim()

  // Remove any HTML tags
  sanitized = sanitizeHtml(sanitized)

  // Basic email validation regex
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/
  if (!emailRegex.test(sanitized)) {
    throw new Error('Invalid email format')
  }

  return sanitized
}

/**
 * Sanitize URL to prevent open redirect vulnerabilities
 */
export function sanitizeUrl(url: string): string {
  if (!url) return ''

  // Remove whitespace
  const sanitized = url.trim()

  // Check for javascript: protocol
  if (/^javascript:/i.test(sanitized)) {
    return ''
  }

  // Check for data: protocol
  if (/^data:/i.test(sanitized)) {
    return ''
  }

  // Only allow http, https, and relative URLs
  if (!/^(https?:)?\/\//i.test(sanitized) && !/^\//.test(sanitized)) {
    return ''
  }

  return sanitized
}

/**
 * Validate URL is from allowed domains (prevent open redirect)
 */
export function isAllowedRedirect(url: string, allowedDomains: string[]): boolean {
  try {
    const urlObj = new URL(url, 'http://dummy.com') // Use dummy base for relative URLs

    // Allow relative URLs
    if (!urlObj.hostname || urlObj.hostname === 'dummy.com') {
      return true
    }

    // Check if domain is in allowed list
    return allowedDomains.some((domain) => {
      return urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`)
    })
  } catch (error) {
    return false
  }
}

/**
 * Sanitize filename to prevent directory traversal
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return ''

  // Remove directory traversal attempts
  let sanitized = filename.replace(/\.\./g, '')
  sanitized = sanitized.replace(/[\/\\]/g, '')

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '')

  // Remove leading dots
  sanitized = sanitized.replace(/^\.+/, '')

  // Limit to alphanumeric, dash, underscore, and one dot for extension
  sanitized = sanitized.replace(/[^a-zA-Z0-9._-]/g, '')

  return sanitized.trim()
}

/**
 * Sanitize JSON to prevent prototype pollution
 */
export function sanitizeJson<T>(input: unknown): T {
  if (typeof input !== 'object' || input === null) {
    return input as T
  }

  // Remove __proto__, constructor, and prototype properties
  const dangerous = ['__proto__', 'constructor', 'prototype']

  function clean(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map(clean)
    }

    if (typeof obj === 'object' && obj !== null) {
      const cleaned: any = {}
      
      for (const [key, value] of Object.entries(obj)) {
        if (!dangerous.includes(key)) {
          cleaned[key] = clean(value)
        }
      }
      
      return cleaned
    }

    return obj
  }

  return clean(input) as T
}

/**
 * Sanitize phone number
 */
export function sanitizePhoneNumber(phone: string): string {
  if (!phone) return ''

  // Remove all non-numeric characters except +
  let sanitized = phone.replace(/[^\d+]/g, '')

  // Ensure + is only at the start
  if (sanitized.includes('+')) {
    const parts = sanitized.split('+')
    sanitized = '+' + parts.join('').replace(/\+/g, '')
  }

  return sanitized
}

/**
 * Sanitize and validate numeric input
 */
export function sanitizeNumber(
  input: string | number,
  options?: {
    min?: number
    max?: number
    allowDecimals?: boolean
  }
): number {
  const num = typeof input === 'string' ? parseFloat(input) : input

  if (isNaN(num) || !isFinite(num)) {
    throw new Error('Invalid number')
  }

  if (options?.min !== undefined && num < options.min) {
    throw new Error(`Number must be at least ${options.min}`)
  }

  if (options?.max !== undefined && num > options.max) {
    throw new Error(`Number must be at most ${options.max}`)
  }

  if (options?.allowDecimals === false && !Number.isInteger(num)) {
    throw new Error('Number must be an integer')
  }

  return num
}

/**
 * Comprehensive input sanitizer
 * Use this as a default for user inputs
 */
export function sanitizeInput(input: string, options?: {
  maxLength?: number
  allowHtml?: boolean
  trim?: boolean
}): string {
  if (!input) return ''

  let sanitized = input

  // Trim by default
  if (options?.trim !== false) {
    sanitized = sanitized.trim()
  }

  // Sanitize HTML unless explicitly allowed
  if (!options?.allowHtml) {
    sanitized = escapeHtml(sanitized)
  }

  // Enforce max length
  if (options?.maxLength && sanitized.length > options.maxLength) {
    sanitized = sanitized.substring(0, options.maxLength)
  }

  return sanitized
}
