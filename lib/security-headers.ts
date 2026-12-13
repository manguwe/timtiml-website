/**
 * Browser protections sent with every page. They stop other sites from embedding yours (clickjacking), block injected
 * scripts from unknown places, force HTTPS and switch off features the site never uses.
 * (The Content-Security-Policy is only applied in production so `npm run dev` keeps working.)
 */
const BLOB = 'https://*.public.blob.vercel-storage.com';
const GA = 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com';

export const CSP = [
  "default-src 'self'",
  // Next.js writes small inline scripts into every page, so inline scripts must stay allowed — everything else is locked to your own files + Google Analytics.
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${BLOB} ${GA}`,
  "font-src 'self' data:",
  `connect-src 'self' https://formspree.io ${GA}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://formspree.io",
  'upgrade-insecure-requests',
].join('; ');

export function securityHeaders(production = process.env.NODE_ENV === 'production') {
  const base = [
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];
  return production ? [...base, { key: 'Content-Security-Policy', value: CSP }] : base;
}

export const adminHeaders = [
  { key: 'Cache-Control', value: 'no-store, max-age=0' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];
