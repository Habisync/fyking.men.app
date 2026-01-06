import { z } from "zod";

// Input validation utilities
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: z.ZodError;
} {
  const result = schema.safeParse(data);
  
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  return { success: false, errors: result.error };
}

// Common validation schemas
export const schemas = {
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string().min(1).max(100),
  uuid: z.string().uuid(),
  url: z.string().url().max(2048),
  phone: z.string().regex(/^\+?[\d\s\-()]{10,20}$/),
  
  // Pagination
  pagination: z.object({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
  }),
  
  // Search
  search: z.object({
    query: z.string().max(200).optional(),
    filters: z.record(z.string(), z.string()).optional(),
    sort: z.enum(["asc", "desc"]).optional(),
    sortBy: z.string().optional(),
  }),
};

// XSS protection - sanitize HTML
export function sanitizeHtml(html: string): string {
  if (typeof window !== "undefined") {
    // Client-side: Use DOMPurify if available
    const DOMPurify = (window as unknown as { DOMPurify?: { sanitize: (html: string) => string } }).DOMPurify;
    if (DOMPurify) {
      return DOMPurify.sanitize(html);
    }
  }
  
  // Basic sanitization fallback
  return html
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

// SQL injection protection - escape string
export function escapeSQL(str: string): string {
  return str
    .replace(/'/g, "''")
    .replace(/\\/g, "\\\\")
    .replace(/\x00/g, "\\0")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\x1a/g, "\\Z");
}

// CSRF token generation
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  if (typeof crypto !== "undefined") {
    crypto.getRandomValues(array);
  }
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Constant-time string comparison (timing attack prevention)
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
}

// Content Security Policy helpers
export function generateNonce(): string {
  const array = new Uint8Array(16);
  if (typeof crypto !== "undefined") {
    crypto.getRandomValues(array);
  }
  return Buffer.from(array).toString("base64");
}

// Input sanitization for user content
export function sanitizeUserInput(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 10000); // Max length
}

// Validate file upload
export interface FileValidationOptions {
  maxSize: number;
  allowedTypes: string[];
}

export function validateFile(
  file: File,
  options: FileValidationOptions
): { valid: boolean; error?: string } {
  if (file.size > options.maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum of ${options.maxSize / 1024 / 1024}MB`,
    };
  }
  
  if (!options.allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`,
    };
  }
  
  return { valid: true };
}

// Password policy validation
export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
}

export function validatePassword(
  password: string,
  policy: PasswordPolicy = {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  }
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (password.length < policy.minLength) {
    errors.push(`Password must be at least ${policy.minLength} characters`);
  }
  
  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }
  
  if (policy.requireLowercase && !/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }
  
  if (policy.requireNumbers && !/\d/.test(password)) {
    errors.push("Password must contain at least one number");
  }
  
  if (policy.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }
  
  return { valid: errors.length === 0, errors };
}

// Rate limiting headers
export function getRateLimitHeaders(
  remaining: number,
  reset: number,
  limit: number
): Record<string, string> {
  return {
    "X-RateLimit-Limit": limit.toString(),
    "X-RateLimit-Remaining": remaining.toString(),
    "X-RateLimit-Reset": reset.toString(),
  };
}
