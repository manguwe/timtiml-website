import type { NextConfig } from 'next';
import { adminHeaders, securityHeaders } from './lib/security-headers';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders() },
      { source: '/admin/:path*', headers: adminHeaders },
      { source: '/api/admin/:path*', headers: adminHeaders },
    ];
  },
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/admin.html', destination: '/admin', permanent: true },
      // Old pages (lessons, pricing, …) that no longer exist → send visitors home instead of a dead end.
      ...['python-lessons', 'c-lessons', 'cpp-lessons', 'csharp-lessons', 'css-lessons', 'html-lessons', 'java-lessons', 'lessons', 'cybersecurity', 'olevel-cs', 'alevel-cs'].map((f) => ({ source: `/${f}.html`, destination: '/', permanent: true })),
      { source: '/learn/:course', destination: '/', permanent: false },
      ...['pricing', 'faq', 'blog', 'design', 'web-dev', 'learn'].map((page) => ({ source: `/${page}`, destination: '/', permanent: false })),
    ];
  },
};

export default config;
