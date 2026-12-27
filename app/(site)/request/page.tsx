import type { Metadata } from 'next';
import { RequestForm } from '@/components/site/RequestForm';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';
import { wa } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Request a Quote',
  description: 'Tell us about your website, mobile app or graphic design project and get a clear quote. Send your request by WhatsApp or email.',
  alternates: { canonical: '/request' },
};

export default async function RequestPage() {
  const { content } = await getSite();
  const { offers, contact } = content;
  const services = offers.items.map((o) => ({ title: o.title, kind: o.kind }));
  if (!services.length) services.push({ title: 'General enquiry', kind: 'other' });
  return (
    <Section id="request">
      <SectionHeader label="Get Started">Request a <span>quote</span></SectionHeader>
      <p className="about-text">
        Fill in the form, then choose how to send it. You can also message us directly
        {contact.whatsapp && <> on <a href={wa('Hello TIMTIML!', contact.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
        {contact.email && <> or by <a href={`mailto:${contact.email}`}>email</a></>}.
      </p>
      <RequestForm services={services} contact={{ whatsapp: contact.whatsapp, whatsapp2: contact.whatsapp2, phone2: contact.phone2, email: contact.email, phone: contact.phone }} />
    </Section>
  );
}
