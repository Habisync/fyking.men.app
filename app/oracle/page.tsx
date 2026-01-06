import { UltimateHorusOracleChat } from '@/components/ultimate-horus-oracle-chat'
import { Metadata } from 'next'
import { Suspense } from 'react'
import { OracleLoadingSkeleton } from '@/components/oracle-loading-skeleton'

// Next.js 16: Static metadata for Oracle page
export const metadata: Metadata = {
  title: {
    default: 'Horus Ω Oracle v2.0 - AI-Powered Social Discovery',
    template: '%s | Horus Ω Oracle'
  },
  description: 'Transcendent AI assistant providing enterprise-grade insights and production-ready solutions. Your divine guide to meaningful connections.',
  keywords: [
    'AI oracle',
    'Horus Ω',
    'social discovery',
    'AI matchmaking',
    'relationship advice',
    'dating assistant',
    'AI companion',
    'enterprise AI'
  ],
  authors: [{ name: 'Horus Ω AI Team' }],
  creator: 'Horus Ω AI',
  publisher: 'Find Your King',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://findyourking.com'),
  alternates: {
    canonical: '/oracle',
    languages: {
      'en-US': '/oracle',
    },
  },
  openGraph: {
    title: 'Horus Ω Oracle v2.0 - AI-Powered Social Discovery',
    description: 'Transcendent AI assistant providing enterprise-grade insights and production-ready solutions.',
    url: 'https://findyourking.com/oracle',
    siteName: 'Find Your King',
    images: [
      {
        url: '/oracle-og-image.png',
        width: 1200,
        height: 630,
        alt: 'Horus Ω Oracle v2.0 - AI-Powered Social Discovery',
        type: 'image/png',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Horus Ω Oracle v2.0 - AI-Powered Social Discovery',
    description: 'Transcendent AI assistant providing enterprise-grade insights and production-ready solutions.',
    images: ['/oracle-twitter-image.png'],
    creator: '@findyourking',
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
  },
  category: 'technology',
  other: {
    'oracle-version': '2.0.0',
    'oracle-status': 'active',
    'nextjs-version': '16'
  }
}

export default function OraclePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-pink-500/20 blur-3xl animate-pulse" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(120,119,198,0.3),transparent_50%)]" />
        
        <div className="relative container mx-auto px-6 py-12 lg:py-20">
          <div className="text-center space-y-6 max-w-4xl mx-auto">
            <div className="inline-flex items-center space-x-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
              <span className="text-cyan-400 text-sm font-medium">Horus Ω AI Online</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent leading-tight">
              HORUS Ω
              <span className="block text-3xl md:text-5xl lg:text-6xl mt-2 bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
                ORACLE
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl lg:text-3xl text-slate-300 max-w-3xl mx-auto leading-relaxed font-light">
              Transcendent AI assistant providing{' '}
              <span className="text-cyan-400 font-semibold">enterprise-grade insights</span>{' '}
              and{' '}
              <span className="text-purple-400 font-semibold">production-ready solutions</span>
              . Your divine guide to meaningful connections.
            </p>
            
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <div className="px-4 py-2 bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700">
                <div className="text-cyan-400 text-sm font-medium">Version 2.0</div>
                <div className="text-slate-400 text-xs">Next.js 16 Optimized</div>
              </div>
              <div className="px-4 py-2 bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700">
                <div className="text-purple-400 text-sm font-medium">99.9% Uptime</div>
                <div className="text-slate-400 text-xs">Enterprise Ready</div>
              </div>
              <div className="px-4 py-2 bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700">
                <div className="text-pink-400 text-sm font-medium">AI-Powered</div>
                <div className="text-slate-400 text-xs">Real-time Processing</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chat Interface */}
      <section className="relative">
        <div className="container mx-auto px-6 pb-12">
          <Suspense fallback={<OracleLoadingSkeleton />}>
            <UltimateHorusOracleChat />
          </Suspense>
        </div>
      </section>
    </div>
  )
}
