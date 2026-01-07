/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tempo configuration
  allowedDevOrigins: process.env.TEMPO === "true" ? ["https://*.tempo.build"] : [],
  
  experimental: {
    serverActions: { bodySizeLimit: '2mb' },
    optimizeCss: true,
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },

  // Next.js 16: Updated image optimizations
  images: {
    // Increased cache TTL from 60s to 4 hours
    minimumCacheTTL: 14400,

    // New security default - allow local IPs in development
    dangerouslyAllowLocalIP: true,

    // Changed from unlimited to 3 redirects
    maximumRedirects: 3,

    // Changed from all qualities to single quality
    qualities: [75],

    // Required for query strings now
    localPatterns: [
      {
        pathname: '/assets/**',
        search: '?v=1',
      },
    ],

    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '*.supabase.co' }
    ],
    
    // Add modern image formats
    formats: ['image/webp', 'image/avif'],
  },

  // Performance optimizations
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },

  // Bundle analysis and optimization
  webpack: (config, { dev, isServer }) => {
    // Production optimizations
    if (!dev && !isServer) {
      config.optimization.splitChunks.chunks = 'all';
    }
    return config;
  },

  // Strict TypeScript
  typescript: {
    ignoreBuildErrors: false,
  },

  // Static optimization
  trailingSlash: false,
}

export default nextConfig
