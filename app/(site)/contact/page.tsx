import type { Metadata } from 'next';
import Link from 'next/link';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';
import { wa } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact TIMTIML directly on WhatsApp, by phone or by email — or request a quote.',
  alternates: { canonical: '/contact' },
};

/** Direct contact only: every option opens the visitor's own WhatsApp / phone / email app. Nothing passes through this website. */
export default async function ContactPage() {
  const { content } = await getSite();
  const c = content.contact;
  const methods = [
    c.whatsapp && { icon: '💬', title: 'WhatsApp', label: c.phone || `+${c.whatsapp}`, note: 'Fastest way to reach us', href: wa('Hello TIMTIML! I would like to talk about a project.', c.whatsapp), ext: true },
    c.whatsapp2 && { icon: '💬', title: 'WhatsApp (2nd number)', label: c.phone2 || `+${c.whatsapp2}`, note: 'Alternative business line', href: wa('Hello TIMTIML! I would like to talk about a project.', c.whatsapp2), ext: true },
    c.email && { icon: '✉️', title: 'Email', label: c.email, note: 'Opens your email app', href: `mailto:${c.email}?subject=${encodeURIComponent('Enquiry from your website')}`, ext: false },
    c.whatsapp && { icon: '📞', title: 'Call', label: c.phone || `+${c.whatsapp}`, note: 'Tap to call from your phone', href: `tel:+${c.whatsapp}`, ext: false },
  ].filter(Boolean) as { icon: string; title: string; label: string; note: string; href: string; ext: boolean }[];
  const socials = [
    c.linkedin && { label: '💼 LinkedIn', href: c.linkedin },
    c.github && { label: '🐙 GitHub', href: c.github },
    c.telegram && { label: '💬 Telegram', href: c.telegram },
    c.facebook && { label: '📘 Facebook', href: c.facebook },
    c.instagram && { label: '📸 Instagram', href: c.instagram },
    c.threads && { label: '🧵 Threads', href: c.threads },
    c.whatsappChannel && { label: '📡 WhatsApp Channel', href: c.whatsappChannel },
  ].filter(Boolean) as { label: string; href: string }[];
  return (
    <Section id="contact">
      <SectionHeader label="Connect">Get in <span>Touch</span></SectionHeader>
      <p className="about-text">Message us directly — it goes straight to us, with no forms in between.{c.location ? ` Based in ${c.location}.` : ''}</p>
      <div className="contact-methods">
        {methods.map((m) => (
          <a key={m.title} className="contact-method" href={m.href} {...(m.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            <div className="cm-icon">{m.icon}</div>
            <strong>{m.title}</strong>
            <span>{m.label}</span>
            <small>{m.note}</small>
          </a>
        ))}
      </div>
      <div className="cta-band">
        <h3>Have a project in mind?</h3>
        <p>The quote form asks the right questions, then opens WhatsApp or your email with everything filled in.</p>
        <Link className="btn btn-primary" href="/request">Request a quote</Link>
      </div>
      {socials.length > 0 && (
        <div className="socials-grid contact-socials">
          {socials.map((s) => (
            <a key={s.label} className="social-btn" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
          ))}
        </div>
      )}
    </Section>
  );
}
