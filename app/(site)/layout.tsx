import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Footer } from '@/components/site/Footer';
import { Loader } from '@/components/site/Loader';
import { Nav } from '@/components/site/Nav';
import { SITE } from '@/lib/site';
import './extra.css'; // must stay BEFORE globals.css so the original stylesheet wins any tie
import './globals.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Always show the latest saved text, pictures and posts the moment you save them in /admin (no waiting, no stale copy).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'TIMTIML | Website, Mobile App & Graphic Design Services',
    template: '%s | TIMTIML',
  },
  description:
    'TIMTIML builds professional websites, mobile apps and graphic designs for businesses and organisations. Request a quote by WhatsApp or email.',
  keywords: [
    'website development', 'mobile app development', 'graphic design', 'poster design', 'logo design', 'web developer Zambia',
    'app developer Zambia', 'TIMTIML', 'Anotida Manguwe',
  ],
  authors: [{ name: 'Anotida Manguwe' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    url: SITE.url,
    title: 'TIMTIML | Websites, Mobile Apps & Graphic Design',
    description: 'Professional websites, mobile apps and designs for your business. Request a quote today.',
  },
  twitter: {
    card: 'summary',
    title: 'TIMTIML',
    description: 'Websites, mobile apps & graphic design for your business.',
  },
  icons: { icon: '/img1.png' },
};

// Runs before first paint so there is no dark→light flash when a visitor chose the light theme.
const THEME_SCRIPT = `try{if(localStorage.getItem('timtiml-theme')==='light')document.body.classList.add('light')}catch(e){}`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <noscript>
          <style>{`.fade-in{opacity:1!important;transform:none!important}#loader{display:none!important}`}</style>
        </noscript>
        <Loader />
        <Nav />
        <main>{children}</main>
        <Footer />
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${SITE.gaId}');`}
        </Script>
      </body>
    </html>
  );
}
