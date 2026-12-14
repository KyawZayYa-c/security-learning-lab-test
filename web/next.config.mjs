/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';
const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000';
const apiOrigin = (() => {
  try {
    return new URL(apiBase).origin;
  } catch {
    return 'http://127.0.0.1:4000';
  }
})();

const scriptSrc = isDev
  ? "'self' 'unsafe-inline' 'unsafe-eval'"
  : "'self' 'unsafe-inline'";

const connectSrc = [
  "'self'",
  'http://127.0.0.1:4000',
  'http://localhost:4000',
  apiOrigin,
  ...(isDev ? ['ws://localhost:3000', 'ws://127.0.0.1:3000'] : []),
]
  .filter((value, index, all) => all.indexOf(value) === index)
  .join(' ');

const csp = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src ${connectSrc}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig = {
  poweredByHeader: false,
  async rewrites() {
    // The playground app calls /app-api/* on its own origin. Next proxies those
    // requests to the loopback API, so the session cookie is first-party and
    // works whether the browser opened localhost or 127.0.0.1.
    return [
      {
        source: '/app-api/:path*',
        destination: `${apiOrigin}/api/app/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
