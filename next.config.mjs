/** @type {import('next').NextConfig} */
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests'
    ].join('; ')
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
  key: 'X-Permitted-Cross-Domain-Policies',
  value: 'none'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload'
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()'
  }
]

// Allow only YouTube frames and thumbnails on the two gallery routes.
const youtubeHeaders = securityHeaders.map(header => header.key === 'Content-Security-Policy'
  ? { ...header, value: header.value
      .replace("img-src 'self' data: blob:", "img-src 'self' data: blob: https://i.ytimg.com")
      .concat('; frame-src https://www.youtube-nocookie.com') }
  : header)

// Turnstile is allowed only on the contact page; inline scripts remain blocked.
const contactHeaders = securityHeaders.map(header => header.key === 'Content-Security-Policy'
  ? { ...header, value: header.value
      .replace("script-src 'self'", "script-src 'self' https://challenges.cloudflare.com")
      .concat('; frame-src https://challenges.cloudflare.com') }
  : header)

// Blog images are fetched from this project's CDN path only. No extra script origins.
const blogHeaders = securityHeaders.map(header => header.key === 'Content-Security-Policy'
  ? { ...header, value: header.value.replace("img-src 'self' data: blob:", "img-src 'self' data: blob: https://cdn.sanity.io/images/2a3jhsqe/") }
  : header)

// The hub shows the existing blog covers and YouTube thumbnails.
const hubHeaders = blogHeaders.map(header => header.key === 'Content-Security-Policy'
  ? { ...header, value: header.value.replace("img-src 'self' data: blob:", "img-src 'self' data: blob: https://i.ytimg.com") }
  : header)

const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders
      },
      {
        source: '/youtube-spanish',
        headers: youtubeHeaders
      },
      {
        source: '/youtube-english',
        headers: youtubeHeaders
      },
      {
        source: '/music',
        headers: youtubeHeaders
      },
      {
        source: '/contact',
        headers: contactHeaders
      },
      {
        source: '/blog/:path*',
        headers: blogHeaders
      },
      {
        source: '/',
        headers: hubHeaders
      }
    ]
  }
}

export default nextConfig
