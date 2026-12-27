import type { Metadata } from 'next';
import { GalleryGrid } from '@/components/site/GalleryGrid';
import Link from 'next/link';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';

export const metadata: Metadata = {
  title: 'Design Portfolio',
  description: 'Posters, flyers and graphic designs by TIMTIML. Request yours.',
  alternates: { canonical: '/gallery' },
};

export default async function GalleryPage() {
  const { portfolio } = await getSite();
  const { gallery } = portfolio;
  return (
    <Section id="gallery">
      <SectionHeader label="Our Designs">Design <span>Portfolio</span></SectionHeader>
      {gallery.length ? (
        <>
          <p className="gallery-lead">Click any picture to view it full size.</p>
          <GalleryGrid items={gallery} />
          <div className="cta-band">
            <h3>Want a design like this?</h3>
            <p>Posters, flyers, logos and social media graphics — request yours and get a quote.</p>
            <Link className="btn btn-primary" href="/request?service=graphic-design">Request yours</Link>
          </div>
        </>
      ) : (
        <p className="gallery-lead">Pictures are coming soon — check back shortly. 🖼️</p>
      )}
    </Section>
  );
}
