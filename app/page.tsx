import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Crown, Diamond, Sparkles, Heart, Star, ArrowRight, MapPin, Shield, Trophy, Users, Globe, Zap, TrendingUp, ShieldCheck, Award, Gem } from 'lucide-react'
import { Metadata } from 'next'

// Next.js 16: Billion Euro App Luxury Metadata - Enterprise Grade
export const metadata: Metadata = {
  title: {
    default: 'Find Your King - Elite Dating Redefined',
    template: '%s | Find Your King'
  },
  description: 'Exclusive dating platform for the elite. AI-powered compatibility matching, luxury experiences, and meaningful connections. Where excellence meets destiny.',
  keywords: [
    'luxury dating',
    'elite dating',
    'premium matchmaking',
    'high-end dating',
    'exclusive dating',
    'millionaire dating',
    'luxury lifestyle',
    'premium connections',
    'AI compatibility',
    'elite singles',
    'luxury relationships',
    'billionaire dating',
    'executive dating',
    'vip dating',
    'luxury matchmaking',
    'exclusive connections'
  ],
  authors: [{ name: 'Find Your King Team', url: 'https://findyourking.com' }],
  creator: 'Find Your King',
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
      'en-AU': '/en-au',
      'fr-FR': '/fr-fr',
      'de-DE': '/de-de',
      'it-IT': '/it-it',
      'es-ES': '/es-es',
      'ja-JP': '/ja-jp'
    },
  },
  openGraph: {
    title: 'Find Your King - Elite Dating Redefined',
    description: 'Exclusive dating platform for the elite. AI-powered compatibility matching and luxury experiences.',
    url: 'https://findyourking.com',
    siteName: 'Find Your King',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Find Your King - Elite Dating Redefined',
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
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Find Your King - Elite Dating Redefined',
    description: 'Exclusive dating platform for the elite. AI-powered compatibility matching and luxury experiences.',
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
  },
}

// Server Component for Billion Euro App Luxury Experience
export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-amber-950/20 to-slate-950">
      {/* Hero Section - Billion Euro App Aesthetic */}
      <section className="relative overflow-hidden">
        {/* Premium Background Effects */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 blur-3xl animate-pulse" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.15),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(168,85,247,0.15),transparent_70%)]" />
        
        {/* Floating Luxury Particles */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-amber-400/30 rounded-full animate-pulse" />
          <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-rose-400/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute bottom-1/4 left-3/4 w-2 h-2 bg-purple-400/30 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute top-1/2 right-1/3 w-2 h-2 bg-yellow-400/30 rounded-full animate-pulse" style={{ animationDelay: '1.5s' }} />
        </div>

        <div className="relative container mx-auto px-6 py-20 lg:py-32">
          <div className="text-center space-y-8 max-w-6xl mx-auto">
            {/* Elite Status Badge */}
            <div className="inline-flex items-center space-x-3 px-6 py-3 bg-gradient-to-r from-amber-500/10 to-rose-500/10 border border-amber-500/20 rounded-full backdrop-blur-sm">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              <span className="text-amber-400 text-sm font-medium tracking-wide">
                BILLION EURO APP
              </span>
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
            </div>

            {/* Luxury Loading Animation */}
            <div className="text-amber-400 font-medium text-lg animate-pulse">
              Initializing exclusive connections...
            </div>

            {/* Main Headline with Billion Euro Typography */}
            <h1 className="text-6xl md:text-8xl lg:text-9xl font-bold bg-gradient-to-r from-amber-400 via-rose-400 to-purple-400 bg-clip-text text-transparent leading-tight tracking-wider">
              Find Your
              <span className="block text-4xl md:text-6xl lg:text-7xl mt-2 bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent animate-pulse">
                King
              </span>
            </h1>

            {/* Subtitle with Billion Euro Typography */}
            <p className="text-xl md:text-2xl lg:text-3xl text-white/80 max-w-4xl mx-auto leading-relaxed font-light tracking-wide">
              Discover meaningful connections with our{' '}
              <span className="text-amber-400 font-semibold">AI-powered</span>{' '}
              compatibility matching. Where{' '}
              <span className="text-rose-400 font-semibold">excellence</span>{' '}
              meets{' '}
              <span className="text-purple-400 font-semibold">destiny</span>
              .
            </p>

            {/* Billion Euro CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
              <Link href="/auth/sign-up" className="group">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 hover:from-amber-600 hover:via-rose-600 hover:to-purple-600 text-white font-semibold px-12 py-8 text-xl shadow-2xl shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-500 group-hover:scale-105 border border-white/20"
                >
                  <Crown className="w-6 h-6 mr-3" />
                  Begin Your Journey
                  <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
              </Link>
              <Link href="/oracle" className="group">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-2 border-white/20 text-white hover:bg-white/10 px-12 py-8 text-xl backdrop-blur-sm bg-slate-950/50 hover:bg-slate-950/50 transition-all duration-500 group-hover:scale-105"
                >
                  <Diamond className="w-6 h-6 mr-3 animate-pulse" />
                  Meet Oracle
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Billion Euro Features Section */}
      <section className="py-20 lg:py-32 bg-slate-950/50 backdrop-blur-sm">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16 lg:mb-24">
            <div className="flex items-center justify-center space-x-3 mb-6">
              <Trophy className="w-8 h-8 text-amber-400" />
              <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight tracking-wide">
                Why Choose
                <span className="bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">
                  Find Your King
                </span>
                ?
              </h2>
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <p className="text-xl lg:text-2xl text-white/70 max-w-3xl mx-auto leading-relaxed font-light tracking-wide">
              Experience the future of{' '}
              <span className="text-amber-400 font-semibold">elite dating</span>{' '}
              with{' '}
              <span className="text-rose-400 font-semibold">cutting-edge AI technology</span>{' '}
              and{' '}
              <span className="text-purple-400 font-semibold">enterprise-grade security</span>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 max-w-7xl mx-auto">
            {/* AI Matching Card */}
            <Card className="bg-gradient-to-br from-amber-900/20 to-rose-900/20 border-amber-500/20 hover:border-amber-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-amber-500 to-rose-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-amber-500/25 group-hover:shadow-amber-500/40 transition-all duration-300 group-hover:scale-110">
                  <Crown className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-amber-400 transition-colors duration-300 leading-tight tracking-wide">
                  AI-Powered Compatibility
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  Our advanced AI analyzes{' '}
                  <span className="text-amber-400 font-semibold">compatibility factors</span>{' '}
                  to find your perfect connections with unprecedented accuracy.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Exclusive Connections Card */}
            <Card className="bg-gradient-to-br from-rose-900/20 to-purple-900/20 border-rose-500/20 hover:border-rose-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-rose-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-rose-500 to-purple-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-rose-500/25 group-hover:shadow-rose-500/40 transition-all duration-300 group-hover:scale-110">
                  <Users className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-rose-400 transition-colors duration-300 leading-tight tracking-wide">
                  Exclusive Connections
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  Focus on{' '}
                  <span className="text-rose-400 font-semibold">quality over quantity</span>
                  . Find people who truly align with your values and elite lifestyle.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Privacy First Card */}
            <Card className="bg-gradient-to-br from-purple-900/20 to-amber-900/20 border-purple-500/20 hover:border-purple-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-purple-500 to-amber-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300 group-hover:scale-110">
                  <Shield className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-purple-400 transition-colors duration-300 leading-tight tracking-wide">
                  Privacy First
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  Your data is protected with{' '}
                  <span className="text-purple-400 font-semibold">enterprise-grade security</span>{' '}
                  and privacy controls you can trust.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Billion Euro Stats Section */}
      <section className="py-20 lg:py-32 bg-gradient-to-r from-amber-900/20 via-rose-900/20 to-purple-900/20 backdrop-blur-sm">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12 max-w-6xl mx-auto">
            <div className="text-center group hover:scale-110 transition-transform duration-300">
              <div className="text-5xl lg:text-7xl font-bold text-white mb-4 group-hover:text-amber-400 transition-colors duration-300">
                100K+
              </div>
              <div className="text-lg lg:text-xl text-white/70 group-hover:text-white/80 transition-colors duration-300">
                Elite Members
              </div>
            </div>
            <div className="text-center group hover:scale-110 transition-transform duration-300">
              <div className="text-5xl lg:text-7xl font-bold text-white mb-4 group-hover:text-rose-400 transition-colors duration-300">
                500K+
              </div>
              <div className="text-lg lg:text-xl text-white/70 group-hover:text-white/80 transition-colors duration-300">
                Premium Matches
              </div>
            </div>
            <div className="text-center group hover:scale-110 transition-transform duration-300">
              <div className="text-5xl lg:text-7xl font-bold text-white mb-4 group-hover:text-purple-400 transition-colors duration-300">
                99.9%
              </div>
              <div className="text-lg lg:text-xl text-white/70 group-hover:text-white/80 transition-colors duration-300">
                Success Rate
              </div>
            </div>
            <div className="text-center group hover:scale-110 transition-transform duration-300">
              <div className="text-5xl lg:text-7xl font-bold text-white mb-4 group-hover:text-yellow-400 transition-colors duration-300">
                24/7
              </div>
              <div className="text-lg lg:text-xl text-white/70 group-hover:text-white/80 transition-colors duration-300">
                Concierge Service
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Premium Features Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16 lg:mb-24">
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight tracking-wide">
              Premium
              <span className="bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">
                Features
              </span>
            </h2>
            <p className="text-xl lg:text-2xl text-white/70 max-w-3xl mx-auto leading-relaxed font-light tracking-wide mt-6">
              Experience the pinnacle of{' '}
              <span className="text-amber-400 font-semibold">luxury dating</span>{' '}
              with our exclusive features.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 max-w-7xl mx-auto">
            {/* VIP Membership */}
            <Card className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 border-amber-500/20 hover:border-amber-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-amber-500 to-yellow-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-amber-500/25 group-hover:shadow-amber-500/40 transition-all duration-300 group-hover:scale-110">
                  <Award className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-amber-400 transition-colors duration-300 leading-tight tracking-wide">
                  VIP Membership
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  Access to{' '}
                  <span className="text-amber-400 font-semibold">exclusive events</span>{' '}
                  and{' '}
                  <span className="text-yellow-400 font-semibold">premium features</span>{' '}
                  reserved for our most valued members.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Global Network */}
            <Card className="bg-gradient-to-br from-rose-900/20 to-rose-950/20 border-rose-500/20 hover:border-rose-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-rose-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-rose-500 to-pink-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-rose-500/25 group-hover:shadow-rose-500/40 transition-all duration-300 group-hover:scale-110">
                  <Globe className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-rose-400 transition-colors duration-300 leading-tight tracking-wide">
                  Global Network
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  Connect with{' '}
                  <span className="text-rose-400 font-semibold">elite singles</span>{' '}
                  in{' '}
                  <span className="text-pink-400 font-semibold">50+ countries</span>{' '}
                  worldwide.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Verified Profiles */}
            <Card className="bg-gradient-to-br from-purple-900/20 to-purple-950/20 border-purple-500/20 hover:border-purple-500/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20 group backdrop-blur-sm">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300 group-hover:scale-110">
                  <ShieldCheck className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
                </div>
                <CardTitle className="text-2xl lg:text-3xl text-white group-hover:text-purple-400 transition-colors duration-300 leading-tight tracking-wide">
                  Verified Profiles
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-white/70 text-lg leading-relaxed text-center font-light">
                  All profiles are{' '}
                  <span className="text-purple-400 font-semibold">verified</span>{' '}
                  and{' '}
                  <span className="text-indigo-400 font-semibold">background-checked</span>{' '}
                  for your safety.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final Billion Euro CTA Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6 text-center">
          <div className="max-w-4xl mx-auto space-y-8 lg:space-y-12">
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight tracking-wide">
              Ready to Find Your{' '}
              <span className="bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent animate-pulse">
                Perfect Match
              </span>
              ?
            </h2>
            <p className="text-xl lg:text-2xl text-white/70 max-w-3xl mx-auto leading-relaxed font-light tracking-wide">
              Join thousands of elite members who have found{' '}
              <span className="text-amber-400 font-semibold">meaningful connections</span>{' '}
              through our AI-powered platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
              <Link href="/auth/sign-up" className="group">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 hover:from-amber-600 hover:via-rose-600 hover:to-purple-600 text-white font-semibold px-12 py-10 text-xl shadow-2xl shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-500 group-hover:scale-105 border border-white/20"
                >
                  <Crown className="w-6 h-6 mr-3" />
                  Create Account
                  <Star className="w-6 h-6 animate-pulse" />
                </Button>
              </Link>
              <Link href="/auth/login" className="group">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-2 border-white/20 text-white hover:bg-white/10 px-12 py-10 text-xl backdrop-blur-sm bg-slate-950/50 hover:bg-slate-950/50 transition-all duration-500 group-hover:scale-105"
                >
                  <Gem className="w-6 h-6 mr-3" />
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
