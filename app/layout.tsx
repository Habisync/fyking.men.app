import './globals.css'
import { AuthProviderWrapper } from '@/components/auth-provider-wrapper'
import { ThemeProvider } from '@/components/theme-provider'
import { Viewport } from 'next'

// Next.js 16: Enhanced viewport configuration
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' }
  ],
  colorScheme: 'dark light',
}

// Next.js 16: Advanced metadata with dynamic generation
export const metadata = {
  title: {
    default: 'Find Your King - AI-Powered Social Discovery',
    template: '%s | Find Your King'
  },
  description: 'Discover meaningful connections with our AI-powered social discovery platform. Where intelligence meets compatibility, and connections become destiny.',
  keywords: [
    'dating',
    'social discovery', 
    'AI matchmaking',
    'compatibility',
    'relationships',
    'connections',
    'dating app',
    'social platform',
    'Horus Ω AI',
    'enterprise dating'
  ],
  authors: [{ name: 'Horus Ω AI Team', url: 'https://findyourking.com' }],
  creator: 'Horus Ω AI',
  publisher: 'Find Your King',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://findyourking.com'),
  alternates: {
    canonical: '/',
    languages: {
      'en-US': '/',
      'en-GB': '/en-gb',
      'en-CA': '/en-ca',
      'en-AU': '/en-au'
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://findyourking.com',
    title: 'Find Your King - AI-Powered Social Discovery',
    description: 'Discover meaningful connections with our AI-powered social discovery platform.',
    siteName: 'Find Your King',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Find Your King - AI-Powered Social Discovery',
        type: 'image/png',
      },
      {
        url: '/og-image-square.png', 
        width: 630,
        height: 630,
        alt: 'Find Your King Logo',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Find Your King - AI-Powered Social Discovery',
    description: 'Discover meaningful connections with our AI-powered social discovery platform.',
    images: ['/twitter-image.png'],
    creator: '@findyourking',
    site: '@findyourking',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_VERIFICATION,
    bing: process.env.BING_SITE_VERIFICATION,
  },
  category: 'social',
  classification: 'Dating',
  referrer: 'origin-when-cross-origin',
  other: {
    'msapplication-TileColor': '#000000',
    'msapplication-config': '/browserconfig.xml',
    'application-name': 'Find Your King',
    'apple-mobile-web-app-title': 'Find Your King',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'mobile-web-app-capable': 'yes',
    'theme-color': '#000000',
    'msapplication-navbutton-color': '#000000',
    'apple-touch-fullscreen': 'yes',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProviderWrapper>
            {children}
          </AuthProviderWrapper>
        </ThemeProvider>
      </body>
    </html>
  )
}