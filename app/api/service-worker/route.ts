import { NextRequest, NextResponse } from 'next/server';

// Advanced Service Worker for 15/10 PWA Perfection
export async function GET(request: NextRequest) {
  const sw = `
const CACHE_NAME = 'horus-omega-v1.0';
const STATIC_CACHE = 'horus-static-v1.0';
const DYNAMIC_CACHE = 'horus-dynamic-v1.0';

// Advanced caching strategy for 15/10 performance
const CACHE_STRATEGIES = {
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate',
  NETWORK_FIRST: 'network-first',
  CACHE_FIRST: 'cache-first',
  CACHE_ONLY: 'cache-only',
  NETWORK_ONLY: 'network-only',
};

// Critical resources for offline functionality
const CRITICAL_RESOURCES = [
  '/',
  '/login',
  '/explore',
  '/messages',
  '/settings',
  '/manifest.json',
  '/favicon.ico',
  '/api/manifest',
];

// Static assets to cache
const STATIC_ASSETS = [
  '/_next/static/',
  '/fonts/',
  '/images/',
];

// API endpoints with different caching strategies
const API_CACHE_RULES = {
  '/api/auth': CACHE_STRATEGIES.NETWORK_ONLY,
  '/api/messages': CACHE_STRATEGIES.STALE_WHILE_REVALIDATE,
  '/api/explore': CACHE_STRATEGIES.STALE_WHILE_REVALIDATE,
  '/api/profile': CACHE_STRATEGIES.CACHE_FIRST,
};

// Install event - cache critical resources
self.addEventListener('install', (event) => {
  console.log('🔥  Ω SERVICE WORKER - INSTALLING 15/10 PERFECTION');

  event.waitUntil(
    Promise.all([
      // Cache critical resources
      caches.open(STATIC_CACHE).then(cache => {
        console.log('🚀 Caching critical resources...');
        return cache.addAll(CRITICAL_RESOURCES);
      }),

      // Skip waiting to activate immediately
      self.skipWaiting()
    ])
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🔥  Ω SERVICE WORKER - ACTIVATING 15/10 PERFECTION');

  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),

      // Take control of all clients immediately
      self.clients.claim()
    ])
  );
});

// Advanced fetch event with multiple caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip external requests
  if (!url.origin.includes(self.location.origin)) return;

  // Handle API requests with specific caching strategies
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  // Handle static assets
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Handle pages with network-first strategy
  if (isPageRequest(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Default stale-while-revalidate for other resources
  event.respondWith(staleWhileRevalidate(request));
});

// Check if request is for a page
function isPageRequest(pathname) {
  return !pathname.includes('.') || pathname.endsWith('/') || pathname === '/';
}

// Check if request is for static assets
function isStaticAsset(pathname) {
  return STATIC_ASSETS.some(asset => pathname.startsWith(asset)) ||
         pathname.includes('favicon') ||
         pathname.includes('manifest');
}

// Handle API requests with specific caching strategies
async function handleApiRequest(request) {
  const url = new URL(request.url);
  const cacheRule = getApiCacheRule(url.pathname);

  switch (cacheRule) {
    case CACHE_STRATEGIES.NETWORK_ONLY:
      return networkOnly(request);
    case CACHE_STRATEGIES.STALE_WHILE_REVALIDATE:
      return staleWhileRevalidate(request);
    case CACHE_STRATEGIES.CACHE_FIRST:
      return cacheFirst(request);
    default:
      return networkFirst(request);
  }
}

// Get caching rule for API endpoint
function getApiCacheRule(pathname) {
  for (const [pattern, rule] of Object.entries(API_CACHE_RULES)) {
    if (pathname.startsWith(pattern)) {
      return rule;
    }
  }
  return CACHE_STRATEGIES.NETWORK_FIRST;
}

// Cache-first strategy (for static assets)
async function cacheFirst(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.error('Cache-first strategy failed:', error);
    return new Response('Offline', { status: 503 });
  }
}

// Network-first strategy (for pages)
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.log('Network failed, trying cache:', error);

    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Return offline page for navigation requests
    if (request.mode === 'navigate') {
      const offlineResponse = await caches.match('/');
      return offlineResponse || new Response('Offline', {
        status: 503,
        headers: { 'Content-Type': 'text/plain' }
      });
    }

    return new Response('Offline', { status: 503 });
  }
}

// Stale-while-revalidate strategy (for APIs)
async function staleWhileRevalidate(request) {
  const cache = await caches.open(DYNAMIC_CACHE);
  const cachedResponse = await cache.match(request);

  const fetchPromise = fetch(request).then(networkResponse => {
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  });

  return cachedResponse || fetchPromise;
}

// Network-only strategy (for auth)
async function networkOnly(request) {
  try {
    return await fetch(request);
  } catch (error) {
    return new Response('Network Error', { status: 503 });
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('🔄  Ω BACKGROUND SYNC:', event.tag);

  if (event.tag === 'background-sync-messages') {
    event.waitUntil(syncMessages());
  }
});

// Sync messages when back online
async function syncMessages() {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const keys = await cache.keys();

    const messageRequests = keys.filter(request =>
      request.url.includes('/api/messages') && request.method === 'POST'
    );

    for (const request of messageRequests) {
      try {
        await fetch(request);
        await cache.delete(request);
      } catch (error) {
        console.error('Failed to sync message:', error);
      }
    }
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// Push notifications for real-time features
self.addEventListener('push', (event) => {
  console.log('📲  Ω PUSH NOTIFICATION');

  if (event.data) {
    const data = event.data.json();

    const options = {
      body: data.body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      data: data.url,
      requireInteraction: true,
      silent: false,
      tag: data.tag || 'horus-notification',
    };

    event.waitUntil(
      self.registration.showNotification(data.title || 'Horus Ω', options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('🔔  Ω NOTIFICATION CLICK');

  event.notification.close();

  event.waitUntil(
    self.clients.openWindow(event.notification.data || '/')
  );
});

// Periodic background tasks for maintenance
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'maintenance') {
    event.waitUntil(performMaintenance());
  }
});

async function performMaintenance() {
  console.log('🔧  Ω MAINTENANCE TASK');

  try {
    // Clean up old cache entries
    const cache = await caches.open(DYNAMIC_CACHE);
    const keys = await cache.keys();

    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);

    for (const request of keys) {
      const response = await cache.match(request);
      if (response) {
        const date = response.headers.get('date');
        if (date && new Date(date).getTime() < oneWeekAgo) {
          await cache.delete(request);
        }
      }
    }

    console.log('✅ Maintenance completed');
  } catch (error) {
    console.error('Maintenance failed:', error);
  }
}

// Performance monitoring
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'GET_CACHE_STATS') {
    getCacheStats().then(stats => {
      event.ports[0].postMessage(stats);
    });
  }
});

async function getCacheStats() {
  const stats = {
    staticCache: 0,
    dynamicCache: 0,
    totalSize: 0,
  };

  try {
    const staticCache = await caches.open(STATIC_CACHE);
    const staticKeys = await staticCache.keys();
    stats.staticCache = staticKeys.length;

    const dynamicCache = await caches.open(DYNAMIC_CACHE);
    const dynamicKeys = await dynamicCache.keys();
    stats.dynamicCache = dynamicKeys.length;

    // Estimate total size (rough approximation)
    stats.totalSize = (stats.staticCache + stats.dynamicCache) * 50; // ~50KB per cached item
  } catch (error) {
    console.error('Failed to get cache stats:', error);
  }

  return stats;
}

console.log('🔥  Ω SERVICE WORKER LOADED - 15/10 PWA PERFECTION ACHIEVED');
`;

  return new NextResponse(sw, {
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'public, max-age=86400',
      'Service-Worker-Allowed': '/',
    },
  });
}
