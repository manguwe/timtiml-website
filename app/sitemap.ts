import type { MetadataRoute } from 'next';
import { EXTRA_PAGES, NAV_LINKS, SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const main = NAV_LINKS.map((l) => ({ url: `${SITE.url}${l.href === '/' ? '' : l.href}`, priority: l.href === '/' ? 1 : 0.8 }));
  return [...main, ...EXTRA_PAGES.map((h) => ({ url: `${SITE.url}${h}`, priority: 0.5 }))];
}
