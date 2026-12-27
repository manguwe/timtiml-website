/** Single source of truth for contact details and links used across the whole site. */
export const SITE = {
  name: 'TIMTIML',
  owner: 'Anotida Manguwe',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://timtiml-website.vercel.app',
  whatsapp: '260768648291',
  whatsappDisplay: '+260 768 648 291',
  email: 'anotida30manguwe12@gmail.com',
  gaId: 'G-GZ0V0S0DWT',
  links: {
    telegram: 'https://t.me/timtiml',
    linkedin: 'https://www.linkedin.com/in/timtiml/',
    facebook: 'https://www.facebook.com/anotida.manguwe.9',
    instagram: 'https://instagram.com/timtiml',
    threads: 'https://www.threads.net/@timtiml',
    github: 'https://github.com/manguwe',
    whatsappChannel: 'https://whatsapp.com/channel/0029VbAZUgU0lwgr2D5i3b1c',
  },
} as const;

export const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Portfolio', href: '/gallery' },
  { label: 'Projects', href: '/projects' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
] as const;

/** Pages that exist but are not in the main menu (footer / links) — still listed in the sitemap. */
export const EXTRA_PAGES = ['/request', '/journal', '/documents', '/cv'] as const;

/** Build a wa.me link. Message text is plain text — encoding is handled here, once. */
export function wa(text?: string | null, number: string = SITE.whatsapp): string {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** URL-friendly id of a service, e.g. "Graphic Design" → "graphic-design" (used by /request?service=…). */
export const serviceSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
