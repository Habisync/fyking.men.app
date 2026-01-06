'use client';

import { useEffect, useState } from 'react';

// Advanced Service Worker Registration for 15/10 PWA Perfection
export default function ServiceWorkerRegister() {
  const [isRegistered, setIsRegistered] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [cacheStats, setCacheStats] = useState(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    // Register service worker on mount
    registerServiceWorker();

    // Listen for online/offline events
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Set initial online status
    setIsOffline(!navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const registerServiceWorker = async () => {
    if ('serviceWorker' in navigator) {
      try {
        console.log('🔥  Ω REGISTERING SERVICE WORKER');

        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        console.log('✅ Service Worker registered:', registration.scope);

        // Handle updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateAvailable(true);
                console.log('🔄  Ω SERVICE WORKER UPDATE AVAILABLE');
              }
            });
          }
        });

        // Handle controller change (new SW activated)
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          console.log('🔄  Ω SERVICE WORKER CONTROLLER CHANGED');
          window.location.reload();
        });

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          console.log('🔔 Notification permission:', permission);
        }

        // Register for background sync if supported (experimental API)
        if ('serviceWorker' in navigator && 'sync' in (registration as any)) {
          try {
            await (registration as any).sync.register('background-sync-messages');
            console.log('🔄 Background sync registered');
          } catch (error) {
            console.log('Background sync not supported or already registered');
          }
        }

        // Register for periodic sync if supported (experimental API)
        if ('serviceWorker' in navigator && 'periodicSync' in (registration as any)) {
          try {
            await (registration as any).periodicSync.register('maintenance', {
              minInterval: 24 * 60 * 60 * 1000, // 24 hours
            });
            console.log('🔧 Periodic sync registered');
          } catch (error) {
            console.log('Periodic sync not supported or already registered');
          }
        }

        setIsRegistered(true);

        // Get initial cache stats
        getCacheStats();

      } catch (error) {
        console.error('❌ Service Worker registration failed:', error);
      }
    } else {
      console.log('⚠️ Service Worker not supported');
    }
  };

  const handleOnline = () => {
    console.log('🌐  Ω BACK ONLINE');
    setIsOffline(false);

    // Sync any pending data
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SYNC_PENDING_DATA',
      });
    }
  };

  const handleOffline = () => {
    console.log('📴  Ω OFFLINE MODE');
    setIsOffline(true);
  };

  const getCacheStats = async () => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const channel = new MessageChannel();

      channel.port1.onmessage = (event) => {
        setCacheStats(event.data);
      };

      navigator.serviceWorker.controller.postMessage(
        { type: 'GET_CACHE_STATS' },
        [channel.port2]
      );
    }
  };

  const updateServiceWorker = () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(registration => {
        registration.update().then(() => {
          console.log('🔄 Service Worker update triggered');
        });
      });
    }
  };

  const skipWaiting = () => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
    }
  };

  // Don't render anything - this is a utility component
  return null;

  // For debugging, uncomment this:
  /*
  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-4 rounded-lg text-xs font-mono z-50">
      <div>PWA Status: {isRegistered ? '✅' : '❌'}</div>
      <div>Online: {isOffline ? '❌' : '✅'}</div>
      {cacheStats && (
        <div>Cache: {cacheStats.staticCache + cacheStats.dynamicCache} items</div>
      )}
      {updateAvailable && (
        <button
          onClick={skipWaiting}
          className="mt-2 px-2 py-1 bg-blue-600 rounded text-white text-xs"
        >
          Update SW
        </button>
      )}
    </div>
  );
  */
}
