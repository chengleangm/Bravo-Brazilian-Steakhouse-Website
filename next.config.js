/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  async redirects() {
    return [{ source: '/events', destination: '/promotions', permanent: true }]
  },
  async rewrites() {
    return { beforeFiles: [{ source: '/robots.txt', destination: '/api/site-robots' }, { source: '/sitemap.xml', destination: '/api/site-map' }], afterFiles: [], fallback: [] }
  },
  outputFileTracingExcludes: {
    '/*': ['./backups/**/*', './.migration-tests/**/*', './.env*', './cookies*.txt', './tests/**/*'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  async headers() {
    return [
      {
        source: '/api/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0',
          },
          { key: 'CDN-Cache-Control', value: 'no-store' },
          { key: 'Vercel-CDN-Cache-Control', value: 'no-store' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
