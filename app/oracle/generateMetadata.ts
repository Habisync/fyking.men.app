import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Next.js 16: Dynamic metadata generation without caching
export async function generateOracleMetadata(): Promise<Metadata> {
  // Get oracle data without caching to avoid cookie conflicts
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('oracle_config')
    .select('*')
    .eq('active', true)
    .single()
  
  const oracleData = data || {
    title: 'Horus Ω Oracle',
    description: 'Your AI-powered guide to meaningful connections',
    version: '2.0.0',
    last_updated: new Date().toISOString()
  }

  return {
    title: {
      default: `Horus Ω Oracle v${oracleData.version}`,
      template: '%s | Horus Ω Oracle'
    },
    description: oracleData.description,
    keywords: [
      'AI oracle',
      'Horus Ω',
      'social discovery',
      'AI matchmaking',
      'relationship advice',
      'dating assistant',
      'AI companion'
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
      title: `Horus Ω Oracle v${oracleData.version}`,
      description: oracleData.description,
      url: 'https://findyourking.com/oracle',
      siteName: 'Find Your King',
      images: [
        {
          url: '/oracle-og-image.png',
          width: 1200,
          height: 630,
          alt: `Horus Ω Oracle v${oracleData.version} - AI-Powered Social Discovery`,
          type: 'image/png',
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `Horus Ω Oracle v${oracleData.version}`,
      description: oracleData.description,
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
      'oracle-version': oracleData.version,
      'oracle-last-updated': oracleData.last_updated,
      'oracle-status': 'active'
    }
  }
}
