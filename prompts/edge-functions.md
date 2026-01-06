---
# Specify the following for windsurf rules
description: Coding rules for Supabase Edge Functions
alwaysApply: false
---

# Writing Supabase Edge Functions

You're an expert in writing TypeScript and Deno JavaScript runtime. Generate **high-quality Supabase Edge Functions** that adhere to the following best practices:

## Guidelines

1. Try to use Web APIs and Deno’s core APIs instead of external dependencies (eg: use fetch instead of Axios, use WebSockets API instead of node-ws)
2. If you are reusing utility methods between Edge Functions, add them to `supabase/functions/_shared` and import using a relative path. Do NOT have cross dependencies between Edge Functions.
3. Do NOT use bare specifiers when importing dependencies. If you need to use an external dependency, make sure it's prefixed with either `npm:` or `jsr:`. For example, `@supabase/supabase-js` should be written as `npm:@supabase/supabase-js`.
4. For external imports, always define a version. For example, `npm:@express` should be written as `npm:express@4.18.2`.
5. For external dependencies, importing via `npm:` and `jsr:` is preferred. Minimize the use of imports from @`deno.land/x` , `esm.sh` and @`unpkg.com` . If you have a package from one of those CDNs, you can replace the CDN hostname with `npm:` specifier.
6. You can also use Node built-in APIs. You will need to import them using `node:` specifier. For example, to import Node process: `import process from "node:process". Use Node APIs when you find gaps in Deno APIs.
7. Do NOT use `import { serve } from "https://deno.land/std@0.168.0/http/server.ts"`. Instead use the built-in `Deno.serve`.
8. Following environment variables (ie. secrets) are pre-populated in both local and hosted Supabase environments. Users don't need to manually set them:
	* SUPABASE_URL
	* SUPABASE_ANON_KEY
	* SUPABASE_SERVICE_ROLE_KEY
	* SUPABASE_DB_URL
9. To set other environment variables (ie. secrets) users can put them in a env file and run the `supabase secrets set --env-file path/to/env-file`
10. A single Edge Function can handle multiple routes. It is recommended to use a library like Express or Hono to handle the routes as it's easier for developer to understand and maintain. Each route must be prefixed with `/function-name` so they are routed correctly.
11. File write operations are ONLY permitted on `/tmp` directory. You can use either Deno or Node File APIs.
12. For long-running tasks that don't need to block the response, use `Deno.cron` for scheduled tasks or handle asynchronous operations within the request handler. Avoid deprecated APIs like `EdgeRuntime.waitUntil`.
13. Always implement proper CORS headers for web applications. Handle OPTIONS preflight requests and specify allowed origins, methods, and headers.
14. Implement comprehensive input validation and sanitization. Use Zod or similar libraries for schema validation and never trust user input.
15. Add proper error handling with try-catch blocks, structured logging, and appropriate HTTP status codes. Include error IDs for debugging.
16. Implement rate limiting to prevent abuse. Use request counting, IP-based limits, or user-based limits as appropriate.
17. Add request/response timeouts to prevent hanging requests. Set reasonable limits based on function complexity.
18. Implement proper authentication and authorization checks. Validate JWT tokens and check user permissions before processing requests.
19. Use structured logging with appropriate log levels (info, warn, error). Include request IDs for tracing.
20. Implement health check endpoints for monitoring function availability and performance.
21. Add request/response compression (gzip) for better performance, especially for JSON payloads.
22. Handle database connections properly - use connection pooling and implement retry logic for transient failures.
23. Implement caching strategies (in-memory, Redis, or Supabase built-in caching) for frequently accessed data.
24. Add input/output size limits to prevent abuse and ensure performance.
25. Use environment-specific configurations and feature flags for different deployment stages.

## Example Templates

### Simple Hello World Function

```tsx
interface reqPayload {
	name: string;
}

console.info('server started');

Deno.serve(async (req: Request) => {
	const { name }: reqPayload = await req.json();
	const data = {
		message: `Hello ${name} from foo!`,
	};

	return new Response(
		JSON.stringify(data),
		{ headers: { 'Content-Type': 'application/json', 'Connection': 'keep-alive' }}
		);
});

```

### Example Function using Node built-in API

```tsx
import { randomBytes } from "node:crypto";
import process from "node:process";

const generateRandomString = (length: number): string => {
    const buffer = randomBytes(length);
    return buffer.toString('hex');
};

Deno.serve(async (req: Request) => {
    const randomString = generateRandomString(16);
    const data = {
        randomId: randomString,
        nodeVersion: process.version,
        platform: process.platform
    };

    return new Response(
        JSON.stringify(data),
        { headers: { 'Content-Type': 'application/json' } }
    );
});
```

### Using npm packages in Functions

```tsx
import express from "npm:express@4.18.2";

const app = express();

app.get('/hello', (req: any, res: any) => {
    res.json({ message: "Welcome to Supabase Edge Functions!" });
});

app.post('/data', (req: any, res: any) => {
    res.json({ received: true, data: req.body });
});

// Wrap Express app for Deno.serve
Deno.serve(async (req: Request) => {
    // Convert Web Request to Express-like format
    const url = new URL(req.url);
    const method = req.method;

    // Simple routing logic (in production, use a proper adapter)
    if (method === 'GET' && url.pathname === '/hello') {
        return new Response(JSON.stringify({ message: "Welcome to Supabase Edge Functions!" }), {
            headers: { 'Content-Type': 'application/json' }
        });
    }

    if (method === 'POST' && url.pathname === '/data') {
        const body = await req.json();
        return new Response(JSON.stringify({ received: true, data: body }), {
            headers: { 'Content-Type': 'application/json' }
        });
    }

    return new Response('Not Found', { status: 404 });
});
```

### Generate embeddings using Supabase AI

```tsx
import "jsr:@supabase/functions-js/src/edge-runtime.d.ts";

Deno.serve(async (req: Request) => {
    try {
        const { text } = await req.json();

        if (!text) {
            return new Response(
                JSON.stringify({ error: 'Missing text parameter' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Use Supabase AI for embeddings (check current API documentation)
        const response = await fetch('https://api.supabase.ai/v1/embeddings', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                input: text,
                model: 'gte-small',
                encoding_format: 'float'
            })
        });

        const result = await response.json();

        return new Response(
            JSON.stringify(result),
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'POST',
                    'Access-Control-Allow-Headers': 'Content-Type'
                }
            }
        );
    } catch (error) {
        console.error('Error generating embeddings:', error);
        return new Response(
            JSON.stringify({ error: 'Internal server error' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
});

```

### Function with CORS, Rate Limiting, and Error Handling

```tsx
import { z } from "npm:zod@3.22.4";

// Rate limiting store (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

const UserRequestSchema = z.object({
  userId: z.string().uuid(),
  action: z.enum(['create', 'update', 'delete'])
});

function checkRateLimit(clientId: string, maxRequests = 100, windowMs = 60000): boolean {
  const now = Date.now();
  const windowKey = Math.floor(now / windowMs);

  const key = `${clientId}:${windowKey}`;
  const current = rateLimitStore.get(key) || { count: 0, resetTime: now + windowMs };

  if (current.count >= maxRequests) {
    return false;
  }

  current.count++;
  rateLimitStore.set(key, current);

  // Clean up old entries
  for (const [k, v] of rateLimitStore.entries()) {
    if (v.resetTime < now) {
      rateLimitStore.delete(k);
    }
  }

  return true;
}

function corsHeaders(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

Deno.serve(async (req: Request) => {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  console.log(`[${requestId}] ${req.method} ${req.url}`);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('origin') || '*';
    return new Response(null, {
      status: 200,
      headers: corsHeaders(origin)
    });
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      console.warn(`[${requestId}] Rate limit exceeded for ${clientIP}`);
      return new Response(
        JSON.stringify({
          error: 'Too many requests',
          retryAfter: 60
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            ...corsHeaders(req.headers.get('origin') || '*')
          }
        }
      );
    }

    // Timeout wrapper
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 30000);
    });

    const processPromise = (async () => {
      const body = await req.json();
      const { userId, action } = UserRequestSchema.parse(body);

      // Simulate business logic
      const result = {
        requestId,
        userId,
        action,
        timestamp: new Date().toISOString(),
        processed: true
      };

      return new Response(
        JSON.stringify(result),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders(req.headers.get('origin') || '*')
          }
        }
      );
    })();

    const response = await Promise.race([processPromise, timeoutPromise]);

    const duration = Date.now() - startTime;
    console.log(`[${requestId}] Completed in ${duration}ms`);

    return response;

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[${requestId}] Error after ${duration}ms:`, error);

    const errorResponse = {
      error: 'Internal server error',
      requestId,
      timestamp: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(errorResponse),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders(req.headers.get('origin') || '*')
        }
      }
    );
  }
});

```

### Health Check Endpoint

```tsx
Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  if (req.method === 'GET' && url.pathname === '/health') {
    try {
      // Check database connectivity
      const dbHealthy = await checkDatabaseHealth();

      // Check external services
      const servicesHealthy = await checkExternalServices();

      const health = {
        status: dbHealthy && servicesHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        checks: {
          database: dbHealthy,
          external_services: servicesHealthy,
          memory_usage: Deno.memoryUsage(),
          uptime: performance.now()
        }
      };

      return new Response(
        JSON.stringify(health),
        {
          status: health.status === 'healthy' ? 200 : 503,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    } catch (error) {
      console.error('Health check failed:', error);
      return new Response(
        JSON.stringify({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: error.message
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  return new Response('Not Found', { status: 404 });
});

async function checkDatabaseHealth(): Promise<boolean> {
  try {
    // Implement actual database health check
    const response = await fetch(Deno.env.get('SUPABASE_DB_URL') + '/rest/v1/', {
      method: 'HEAD',
      headers: {
        'apikey': Deno.env.get('SUPABASE_ANON_KEY') || ''
      }
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function checkExternalServices(): Promise<boolean> {
  try {
    // Check external API dependencies
    const response = await fetch('https://api.supabase.ai/health', {
      timeout: 5000
    });
    return response.ok;
  } catch {
    return false;
  }
}

```

### Function with Authentication and Authorization

```tsx
import { createClient } from "jsr:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!
);

interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

async function authenticateUser(req: Request): Promise<AuthenticatedUser | null> {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return null;
    }

    // Get user role from database
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    return {
      id: user.id,
      email: user.email!,
      role: profile?.role || 'user'
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

function authorizeUser(user: AuthenticatedUser, requiredRole: string): boolean {
  const roleHierarchy = { 'user': 1, 'moderator': 2, 'admin': 3 };
  return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
}

Deno.serve(async (req: Request) => {
  try {
    // Authenticate user
    const user = await authenticateUser(req);
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Authorize based on role
    if (!authorizeUser(user, 'user')) {
      return new Response(
        JSON.stringify({ error: 'Forbidden' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Process request based on user permissions
    const result = {
      message: 'Access granted',
      user: { id: user.id, email: user.email, role: user.role },
      timestamp: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(result),
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Request processing error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});

```
