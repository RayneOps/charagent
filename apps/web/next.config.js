/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const api = process.env.API_INTERNAL_URL || 'http://localhost:8001'
    return ['/api/:path*', '/health/:path*'].map(source => ({source, destination: api + source}))
  },
  poweredByHeader: false,
}

module.exports = nextConfig
