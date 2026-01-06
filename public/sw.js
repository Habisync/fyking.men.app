const CACHE_NAME = 'omnimirror-v2'
const STATIC_CACHE = 'omnimirror-static-v2'
const DYNAMIC_CACHE = 'omnimirror-dynamic-v2'
const API_CACHE = 'omnimirror-api-v2'
const IMAGE_CACHE = 'omnimirror-images-v2'

// Cache size limits
const MAX_DYNAMIC_CACHE_SIZE = 100
const MAX_API_CACHE_SIZE = 50
const MAX_IMAGE_CACHE_SIZE = 200
const CACHE_EXPIRATION_MS = 24 * 60 * 60 * 1000 // 24 hours

// Enterprise service worker for PWA functionality
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...')
  
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then((cache) => {
        return cache.addAll([
          '/',
          '/offline',
          '/manifest.json',
          '/_next/static/css/app/layout.css',
          '/_next/static/chunks/webpack.js',
          '/_next/static/chunks/main-app.js',
          '/_next/static/chunks/app/_app-client.js',
          '/_next/static/chunks/app/page-client.js',
          '/icons/icon-144x144.png',
          '/icons/icon-192x192.png',
          '/icons/icon-512x512.png',
          '/icons/badge.png'
        ]).catch((err) => {
          console.warn('[SW] Some assets failed to cache during install:', err)
        })
      }),
      // Pre-create other caches
      caches.open(DYNAMIC_CACHE),
      caches.open(API_CACHE),
      caches.open(IMAGE_CACHE)
    ])
  )
  
  // Activate immediately
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...')
  
  const validCaches = [STATIC_CACHE, DYNAMIC_CACHE, API_CACHE, IMAGE_CACHE]
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (!validCaches.includes(cacheName)) {
              console.log('[SW] Deleting old cache:', cacheName)
              return caches.delete(cacheName)
            }
          })
        )
      }),
      // Claim all clients immediately
      self.clients.claim(),
      // Clean expired entries
      cleanExpiredCacheEntries()
    ])
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== 'GET') return

  // Skip external requests
  if (url.origin !== location.origin) return

  // Skip WebSocket and other special protocols
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return

  // Skip browser extension requests
  if (url.pathname.startsWith('/browser-sync/')) return

  // Handle API requests with stale-while-revalidate
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request, url))
    return
  }

  // Handle images with cache-first and lazy loading
  if (isImageAsset(url.pathname)) {
    event.respondWith(handleImageRequest(request))
    return
  }

  // Handle static assets with cache-first strategy
  if (isStaticAsset(url.pathname)) {
    event.respondWith(handleStaticAsset(request))
    return
  }

  // Handle pages with network-first strategy
  event.respondWith(handlePageRequest(request))
})

async function handleApiRequest(request, url) {
  const cacheKey = new Request(url.pathname + url.search)
  
  // Determine cache strategy based on API endpoint
  const isVolatile = url.pathname.includes('/messages') || 
                     url.pathname.includes('/notifications') ||
                     url.pathname.includes('/realtime')
  
  if (isVolatile) {
    // Network-only for real-time data
    return handleVolatileApiRequest(request)
  }
  
  // Stale-while-revalidate for other API requests
  return handleStaleWhileRevalidate(request, cacheKey, API_CACHE)
}

async function handleVolatileApiRequest(request) {
  try {
    const response = await fetchWithTimeout(request, 10000)
    return response
  } catch (error) {
    console.log('[SW] Volatile API request failed:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Offline',
        message: 'Real-time data unavailable offline',
        offline: true
      }),
      { 
        status: 503,
        headers: { 
          'Content-Type': 'application/json',
          'X-Offline': 'true'
        }
      }
    )
  }
}

async function handleStaleWhileRevalidate(request, cacheKey, cacheName) {
  const cache = await caches.open(cacheName)
  const cachedResponse = await cache.match(cacheKey)
  
  const fetchPromise = fetchWithTimeout(request, 15000)
    .then(async (response) => {
      if (response.ok) {
        const responseToCache = response.clone()
        // Add timestamp for expiration checking
        const headers = new Headers(responseToCache.headers)
        headers.set('X-Cached-At', Date.now().toString())
        
        const cachedResponseWithTimestamp = new Response(await responseToCache.blob(), {
          status: responseToCache.status,
          statusText: responseToCache.statusText,
          headers
        })
        
        await cache.put(cacheKey, cachedResponseWithTimestamp)
        await trimCache(cacheName, MAX_API_CACHE_SIZE)
      }
      return response
    })
    .catch((error) => {
      console.log('[SW] Revalidation failed:', error)
      return null
    })
  
  if (cachedResponse) {
    // Check if cache is expired
    const cachedAt = cachedResponse.headers.get('X-Cached-At')
    const isExpired = cachedAt && (Date.now() - parseInt(cachedAt)) > CACHE_EXPIRATION_MS
    
    if (!isExpired) {
      // Return cached response, update in background
      fetchPromise.catch(() => {})
      return cachedResponse
    }
  }
  
  // Wait for network if no cache or expired
  const networkResponse = await fetchPromise
  
  if (networkResponse) {
    return networkResponse
  }
  
  // Return stale cache if network failed
  if (cachedResponse) {
    return cachedResponse
  }
  
  return new Response(
    JSON.stringify({ 
      error: 'Offline',
      message: 'No network connection available',
      offline: true
    }),
    { 
      status: 503,
      headers: { 
        'Content-Type': 'application/json',
        'X-Offline': 'true'
      }
    }
  )
}

async function handleImageRequest(request) {
  const cache = await caches.open(IMAGE_CACHE)
  const cachedResponse = await cache.match(request)
  
  if (cachedResponse) {
    return cachedResponse
  }
  
  try {
    const response = await fetchWithTimeout(request, 30000)
    
    if (response.ok) {
      const responseToCache = response.clone()
      await cache.put(request, responseToCache)
      await trimCache(IMAGE_CACHE, MAX_IMAGE_CACHE_SIZE)
    }
    
    return response
  } catch (error) {
    console.log('[SW] Image request failed:', error)
    
    // Return placeholder image for failed requests
    return new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
        <rect fill="#1a1a1a" width="200" height="200"/>
        <text fill="#666" font-family="Arial" font-size="14" x="50%" y="50%" text-anchor="middle" dy=".3em">Image Offline</text>
      </svg>`,
      { 
        status: 200,
        headers: { 
          'Content-Type': 'image/svg+xml',
          'X-Offline-Placeholder': 'true'
        }
      }
    )
  }
}

async function handleStaticAsset(request) {
  const cachedResponse = await caches.match(request)
  
  if (cachedResponse) {
    // Refresh cache in background for static assets
    refreshCacheInBackground(request, STATIC_CACHE)
    return cachedResponse
  }
  
  try {
    const response = await fetchWithTimeout(request, 15000)
    
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE)
      await cache.put(request, response.clone())
    }
    
    return response
  } catch (error) {
    console.log('[SW] Static asset failed:', error)
    return new Response('Asset not available offline', { 
      status: 404,
      headers: { 'X-Offline': 'true' }
    })
  }
}

async function handlePageRequest(request) {
  try {
    const response = await fetchWithTimeout(request, 20000)
    
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE)
      await cache.put(request, response.clone())
      await trimCache(DYNAMIC_CACHE, MAX_DYNAMIC_CACHE_SIZE)
    }
    
    return response
  } catch (error) {
    console.log('[SW] Page request failed, trying cache:', error)
    
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    
    // Return offline page as fallback
    const offlinePage = await caches.match('/offline')
    if (offlinePage) {
      return offlinePage
    }
    
    return new Response(
      '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>You are offline</h1><p>Please check your internet connection.</p></body></html>',
      { 
        status: 503,
        headers: { 
          'Content-Type': 'text/html',
          'X-Offline': 'true'
        }
      }
    )
  }
}

function isStaticAsset(pathname) {
  return (
    pathname.includes('/_next/static/') ||
    pathname.includes('/icons/') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.woff') ||
    pathname.endsWith('.woff2') ||
    pathname.endsWith('.ttf') ||
    pathname.endsWith('.eot')
  )
}

function isImageAsset(pathname) {
  return (
    pathname.includes('/images/') ||
    pathname.includes('/avatars/') ||
    pathname.includes('/uploads/') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.jpg') ||
    pathname.endsWith('.jpeg') ||
    pathname.endsWith('.gif') ||
    pathname.endsWith('.webp') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.avif')
  )
}

// Utility: Fetch with timeout
async function fetchWithTimeout(request, timeout = 10000) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)
  
  try {
    const response = await fetch(request, { signal: controller.signal })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

// Utility: Trim cache to max size (LRU-style)
async function trimCache(cacheName, maxSize) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  
  if (keys.length > maxSize) {
    const keysToDelete = keys.slice(0, keys.length - maxSize)
    await Promise.all(keysToDelete.map((key) => cache.delete(key)))
    console.log(`[SW] Trimmed ${keysToDelete.length} entries from ${cacheName}`)
  }
}

// Utility: Refresh cache in background
function refreshCacheInBackground(request, cacheName) {
  fetch(request)
    .then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(cacheName)
        await cache.put(request, response)
      }
    })
    .catch(() => {
      // Silent fail for background refresh
    })
}

// Utility: Clean expired cache entries
async function cleanExpiredCacheEntries() {
  const cacheNames = [DYNAMIC_CACHE, API_CACHE]
  
  for (const cacheName of cacheNames) {
    try {
      const cache = await caches.open(cacheName)
      const keys = await cache.keys()
      
      for (const key of keys) {
        const response = await cache.match(key)
        if (response) {
          const cachedAt = response.headers.get('X-Cached-At')
          if (cachedAt && (Date.now() - parseInt(cachedAt)) > CACHE_EXPIRATION_MS) {
            await cache.delete(key)
          }
        }
      }
    } catch (error) {
      console.log(`[SW] Error cleaning ${cacheName}:`, error)
    }
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag)
  
  switch (event.tag) {
    case 'background-sync-messages':
      event.waitUntil(syncOfflineMessages())
      break
    case 'background-sync-likes':
      event.waitUntil(syncOfflineLikes())
      break
    case 'background-sync-profile':
      event.waitUntil(syncOfflineProfileUpdates())
      break
    default:
      console.log('[SW] Unknown sync tag:', event.tag)
  }
})

async function syncOfflineMessages() {
  try {
    const offlineMessages = await getOfflineMessages()

    for (const message of offlineMessages) {
      try {
        const response = await Promise.race([
          fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(message)
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), 15000)
          )
        ])

        if (response.ok) {
          await removeOfflineMessage(message.id)
        }
      } catch (error) {
        console.log('[SW] Failed to sync message:', error)
      }
    }
  } catch (error) {
    console.log('[SW] Background sync failed:', error)
  }
}

async function syncOfflineLikes() {
  try {
    const offlineLikes = await getFromIndexedDB('offline-likes')

    for (const like of offlineLikes) {
      try {
        const response = await fetchWithTimeout(
          new Request('/api/likes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(like)
          }),
          15000
        )

        if (response.ok) {
          await removeOfflineLike(like.id)
        }
      } catch (error) {
        console.log('[SW] Failed to sync like:', error)
      }
    }
  } catch (error) {
    console.log('[SW] Background sync failed:', error)
  }
}

async function syncOfflineProfileUpdates() {
  try {
    const offlineUpdates = await getFromIndexedDB('offline-profile-updates')

    for (const update of offlineUpdates) {
      try {
        const response = await fetchWithTimeout(
          new Request('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(update)
          }),
          15000
        )

        if (response.ok) {
          await removeOfflineProfileUpdate(update.id)
        }
      } catch (error) {
        console.log('[SW] Failed to sync profile update:', error)
      }
    }
  } catch (error) {
    console.log('[SW] Background sync failed:', error)
  }
}

// Helper functions for offline storage (IndexedDB simulation)
async function getOfflineMessages() {
  // In a real implementation, this would use IndexedDB
  return []
}

async function removeOfflineMessage(messageId) {
  // In a real implementation, this would use IndexedDB
  console.log('[SW] Removed offline message:', messageId)
}

async function getFromIndexedDB(storeName) {
  // In a real implementation, this would use IndexedDB
  return []
}

async function removeOfflineLike(likeId) {
  // In a real implementation, this would use IndexedDB
  console.log('[SW] Removed offline like:', likeId)
}

async function removeOfflineProfileUpdate(updateId) {
  // In a real implementation, this would use IndexedDB
  console.log('[SW] Removed offline profile update:', updateId)
}

// Push notifications
self.addEventListener('push', (event) => {
  const options = {
    body: event.data?.text() || 'New notification',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Explore',
        icon: '/icons/explore.png'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/icons/close.png'
      }
    ]
  }

  event.waitUntil(
    self.registration.showNotification('OmniMirror', options)
  )
})

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/explore')
    )
  } else if (event.action === 'close') {
    // Just close the notification
  } else {
    // Default: open the app
    event.waitUntil(
      clients.matchAll().then((clientList) => {
        for (const client of clientList) {
          if (client.url === '/' && 'focus' in client) {
            return client.focus()
          }
        }
        if (clients.openWindow) {
          return clients.openWindow('/')
        }
      })
    )
  }
})

// Periodic background sync
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'update-user-location') {
    event.waitUntil(updateUserLocation())
  }
})

async function updateUserLocation() {
  try {
    if ('geolocation' in self) {
      // This would need to be implemented with proper permissions
      console.log('[SW] Periodic location update')
    }
  } catch (error) {
    console.log('[SW] Location update failed:', error)
  }
}

// Cache cleanup
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
