"use client";

import { createContext, useContext, ReactNode, useEffect } from 'react';

interface AnalyticsContextType {
  trackEvent: (event: string, properties?: Record<string, any>) => void;
  trackPageView: (page: string, properties?: Record<string, any>) => void;
  trackUserAction: (action: string, properties?: Record<string, any>) => void;
  trackError: (error: Error, context?: Record<string, any>) => void;
}

const AnalyticsContext = createContext<AnalyticsContextType | null>(null);

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Initialize analytics services
    if (typeof window !== 'undefined') {
      // Google Analytics
      if (process.env.NEXT_PUBLIC_GA_ID) {
        // Initialize GA4
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`;
        document.head.appendChild(script);

        (window as any).dataLayer = (window as any).dataLayer || [];
        function gtag(...args: any[]) {
          (window as any).dataLayer.push(args);
        }
        (window as any).gtag = gtag;
        gtag('js', new Date());
        gtag('config', process.env.NEXT_PUBLIC_GA_ID);
      }

      // Mixpanel or other analytics services
      if (process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
        // Initialize Mixpanel
      }

      // Sentry for error tracking
      if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
        // Initialize Sentry
      }
    }
  }, []);

  const trackEvent = (event: string, properties?: Record<string, any>) => {
    // Track to all configured analytics services
    if (typeof window !== 'undefined') {
      // Google Analytics
      if ((window as any).gtag) {
        (window as any).gtag('event', event, properties);
      }

      // Mixpanel
      if ((window as any).mixpanel) {
        (window as any).mixpanel.track(event, properties);
      }

      // Log to console in development
      if (process.env.NODE_ENV === 'development') {
        console.log('[Analytics]', event, properties);
      }
    }
  };

  const trackPageView = (page: string, properties?: Record<string, any>) => {
    trackEvent('page_view', { page_path: page, ...properties });
  };

  const trackUserAction = (action: string, properties?: Record<string, any>) => {
    trackEvent('user_action', { action, ...properties });
  };

  const trackError = (error: Error, context?: Record<string, any>) => {
    trackEvent('error', {
      error_message: error.message,
      error_stack: error.stack,
      ...context
    });
  };

  return (
    <AnalyticsContext.Provider value={{
      trackEvent,
      trackPageView,
      trackUserAction,
      trackError
    }}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const context = useContext(AnalyticsContext);
  if (!context) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return context;
}
