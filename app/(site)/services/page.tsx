import type { Metadata } from 'next';
import Link from 'next/link';
import { GalleryGrid } from '@/components/site/GalleryGrid';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';
import { serviceSlug } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Services — Websites, Mobile Apps & Graphic Design',
  description: 'Website development, mobile app development, graphic design and IT help for businesses and organisations. Request a quote.',
  alternates: { canonical: '/services' },
};

export default async function ServicesPage() {
  const { content, portfolio } = await getSite();
  const { offers, business } = content;
  const design = offers.items.find((o) => o.kind === 'design');
  return (
    <>
      <Section id="services">
        <SectionHeader label="What We Do">Our <span>Services</span></SectionHeader>
        {offers.intro && <p className="about-text">{offers.intro}</p>}
        <div className="projects-grid">
          {offers.items.map((o) => (
            <div className="project-card svc-card" key={o.title}>
              <div className="project-thumb">{o.icon}</div>
              <div className="project-body svc-body">
                <div className="project-title">{o.title}</div>
                <div className="project-desc">{o.text}</div>
                {o.points.length > 0 && (
                  <ul className="project-features">
                    {o.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
                <div className="svc-actions">
                  <Link className="btn btn-primary" href={`/request?service=${serviceSlug(o.title)}`}>Request a quote</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {design && (
        <Section id="design">
          <SectionHeader label="Graphic Design">Our <span>Posters &amp; Designs</span></SectionHeader>
          {portfolio.gallery.length > 0 ? <GalleryGrid items={portfolio.gallery.slice(0, 8)} /> : <p className="about-text">Our design portfolio is being added — contact us to see examples.</p>}
          <div className="cta-band">
            <h3>Request yours</h3>
            <p>Posters, flyers, logos, social media graphics and more — tell us what you need.</p>
            <Link className="btn btn-primary" href={`/request?service=${serviceSlug(design.title)}`}>Request a design</Link>
            {portfolio.gallery.length > 8 && <Link className="btn btn-outline" href="/gallery">See all designs</Link>}
          </div>
        </Section>
      )}

      {business.steps.length > 0 && (
        <Section id="process">
          <SectionHeader label="How It Works">Simple <span>process</span></SectionHeader>
          <div className="history-grid">
            {business.steps.map((s, i) => (
              <div className="history-card" key={s.title}>
                <div className="history-card-year">Step {i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
