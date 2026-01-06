import { NextRequest } from "next/server";

interface RateLimitConfig {
  interval: number;
  uniqueTokenPerInterval: number;
}

interface RateLimitStore {
  count: number;
  timestamp: number;
}

const store = new Map<string, RateLimitStore>();

export async function rateLimit(
  request: NextRequest,
  config: RateLimitConfig = { interval: 60000, uniqueTokenPerInterval: 100 }
): Promise<{ success: boolean; remaining: number; reset: number }> {
  const ip = request.headers.get("x-forwarded-for") || 
             request.headers.get("x-real-ip") || 
             "unknown";
  
  const key = `rate-limit:${ip}`;
  const now = Date.now();
  
  const current = store.get(key);
  
  if (!current || now - current.timestamp > config.interval) {
    store.set(key, { count: 1, timestamp: now });
    return {
      success: true,
      remaining: config.uniqueTokenPerInterval - 1,
      reset: now + config.interval,
    };
  }
  
  if (current.count >= config.uniqueTokenPerInterval) {
    return {
      success: false,
      remaining: 0,
      reset: current.timestamp + config.interval,
    };
  }
  
  current.count += 1;
  store.set(key, current);
  
  return {
    success: true,
    remaining: config.uniqueTokenPerInterval - current.count,
    reset: current.timestamp + config.interval,
  };
}

// Sliding window rate limiter
export class SlidingWindowRateLimiter {
  private windows: Map<string, number[]> = new Map();
  private windowSize: number;
  private maxRequests: number;

  constructor(windowSizeMs: number = 60000, maxRequests: number = 100) {
    this.windowSize = windowSizeMs;
    this.maxRequests = maxRequests;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowSize;
    
    let requests = this.windows.get(key) || [];
    requests = requests.filter((timestamp) => timestamp > windowStart);
    
    if (requests.length >= this.maxRequests) {
      return false;
    }
    
    requests.push(now);
    this.windows.set(key, requests);
    
    return true;
  }

  getRemaining(key: string): number {
    const now = Date.now();
    const windowStart = now - this.windowSize;
    
    const requests = (this.windows.get(key) || []).filter(
      (timestamp) => timestamp > windowStart
    );
    
    return Math.max(0, this.maxRequests - requests.length);
  }

  reset(key: string): void {
    this.windows.delete(key);
  }
}

// Token bucket rate limiter
export class TokenBucketRateLimiter {
  private buckets: Map<string, { tokens: number; lastRefill: number }> = new Map();
  private capacity: number;
  private refillRate: number;

  constructor(capacity: number = 100, refillRatePerSecond: number = 10) {
    this.capacity = capacity;
    this.refillRate = refillRatePerSecond;
  }

  consume(key: string, tokens: number = 1): boolean {
    const now = Date.now();
    let bucket = this.buckets.get(key);
    
    if (!bucket) {
      bucket = { tokens: this.capacity, lastRefill: now };
    }
    
    // Refill tokens
    const elapsed = (now - bucket.lastRefill) / 1000;
    bucket.tokens = Math.min(
      this.capacity,
      bucket.tokens + elapsed * this.refillRate
    );
    bucket.lastRefill = now;
    
    if (bucket.tokens >= tokens) {
      bucket.tokens -= tokens;
      this.buckets.set(key, bucket);
      return true;
    }
    
    this.buckets.set(key, bucket);
    return false;
  }

  getTokens(key: string): number {
    const bucket = this.buckets.get(key);
    return bucket ? Math.floor(bucket.tokens) : this.capacity;
  }
}
