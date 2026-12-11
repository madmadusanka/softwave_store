/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    // Proxy API calls so the storefront can hit a relative /store/... even
    // when served from a different origin.
    const STORE_API = process.env.NEXT_PUBLIC_STORE_API_URL || "http://localhost:9000/store"
    return [
      { source: "/api-store/:path*", destination: `${STORE_API}/:path*` },
    ]
  },
}

module.exports = nextConfig
