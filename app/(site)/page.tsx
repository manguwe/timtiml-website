import type { Metadata } from 'next';
import Link from 'next/link';
import { GalleryGrid } from '@/components/site/GalleryGrid';
import { RichText, formatDate } from '@/components/site/RichText';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';
import { serviceSlug, wa } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const { content, posts, portfolio } = await getSite();
  const { business, offers, contact, projects, hero } = content;
  const { profile, gallery } = portfolio;
  const design = offers.items.find((o) => o.kind === 'design');
  const featured = projects.filter((p) => p.status === 'Live' || p.status === 'In development').sort((a, b) => (a.status === 'Live' ? 0 : 1) - (b.status === 'Live' ? 0 : 1)).slice(0, 3);
  return (
    <>
      <section id="home">
        <div className="hero-inner">
          <div>
            <div className="hero-tag">Websites · Mobile Apps · Graphic Design</div>
            <div className="hero-name">
              <em>{business.name}</em>
            </div>
            <p className="hero-headline">{business.headline}</p>
            <p className="hero-sub">{business.sub}</p>
            <Link className="btn btn-primary" href="/request">Request a quote</Link>
            <Link className="btn btn-outline" href="/gallery">See our work</Link>
            <div className="hero-links">
              {contact.whatsapp && <a className="social-btn" href={wa('Hello TIMTIML! I saw your website and I would like to talk.', contact.whatsapp)} target="_blank" rel="noopener noreferrer">💬 WhatsApp us</a>}
              {contact.email && <a className="social-btn" href={`mailto:${contact.email}`}>✉️ Email us</a>}
            </div>
          </div>
          <div className={`hero-badge${profile ? ' has-photo' : ''}`}>
            {profile ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.url} alt={business.name} />
            ) : (
              <div className="hero-badge-inner">
                TIM
                <br />
                timL
              </div>
            )}
          </div>
        </div>
      </section>

      {offers.items.length > 0 && (
        <Section id="services">
          <SectionHeader label="What We Do">Our <span>Services</span></SectionHeader>
          {offers.intro && <p className="about-text">{offers.intro}</p>}
          <div className="gd-cards">
            {offers.items.map((o) => (
              <div className="gd-card svc-card" key={o.title}>
                <div className="gd-card-icon">{o.icon}</div>
                <h4>{o.title}</h4>
                <p>{o.text}</p>
                <div className="svc-actions" style={{ marginTop: '1rem' }}>
                  <Link className="btn btn-primary" href={`/request?service=${serviceSlug(o.title)}`}>Request this</Link>
                </div>
              </div>
            ))}
          </div>
          <p className="home-more"><Link href="/services">See everything included →</Link></p>
        </Section>
      )}

      {design && (
        <Section id="design-showcase">
          <SectionHeader label="Graphic Design">Posters &amp; <span>Designs</span></SectionHeader>
          {gallery.length > 0 ? (
            <>
              <p className="about-text">A few of our designs. Click any picture to see it bigger.</p>
              <GalleryGrid items={gallery.slice(0, 6)} />
            </>
          ) : (
            <p className="about-text">Our design portfolio is being added — contact us to see examples.</p>
          )}
          <div className="cta-band">
            <h3>Want a design like this?</h3>
            <p>Tell us what you need — a poster, flyer, logo or social media graphic — and get a quote.</p>
            <Link className="btn btn-primary" href={`/request?service=${serviceSlug(design.title)}`}>Request yours</Link>
            <Link className="btn btn-outline" href="/gallery">Full portfolio</Link>
          </div>
        </Section>
      )}

      {business.steps.length > 0 && (
        <Section id="process">
          <SectionHeader label="How It Works">From idea to <span>delivery</span></SectionHeader>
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

      {featured.length > 0 && (
        <Section id="work">
          <SectionHeader label="Our Work">Software we&apos;ve <span>built</span></SectionHeader>
          <div className="history-grid">
            {featured.map((p) => (
              <div className="history-card" key={p.id}>
                <div className="history-card-year">{p.status}</div>
                <h3>{p.icon} {p.title}</h3>
                <p>{p.desc.length > 170 ? `${p.desc.slice(0, 170)}…` : p.desc}</p>
              </div>
            ))}
          </div>
          <p className="home-more"><Link href="/projects">See all projects →</Link></p>
        </Section>
      )}

      <Section id="founder">
        <SectionHeader label="Who's Behind It">Meet the <span>founder</span></SectionHeader>
        <div className="founder">
          {profile && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.url} alt="Anotida Manguwe" />
          )}
          <p>
            <RichText text={business.founderNote} />
            {hero.sub ? <><br /><br />{hero.sub}</> : null}
            <br /><br />
            <Link href="/about">About me →</Link> · <Link href="/cv">View my CV →</Link>
          </p>
        </div>
      </Section>

      {posts.length > 0 && (
        <Section id="latest">
          <SectionHeader label="Journal">Latest <span>Updates</span></SectionHeader>
          <div className="journal-list">
            {posts.slice(0, 3).map((p) => (
              <article className="journal-card" key={p.id}>
                <div className="journal-date">{formatDate(p.date)}</div>
                <h3>{p.title}</h3>
                {p.body && <p className="journal-body"><RichText text={p.body.length > 220 ? `${p.body.slice(0, 220)}…` : p.body} /></p>}
              </article>
            ))}
          </div>
          <p className="home-more"><Link href="/journal">See all updates →</Link></p>
        </Section>
      )}

      <section className="qa-section">
        <div className="cta-band">
          <h3>Ready to start your project?</h3>
          <p>Send us a request and you&apos;ll get a clear plan and quote.</p>
          <Link className="btn btn-primary" href="/request">Request a quote</Link>
          {contact.whatsapp && <a className="btn btn-outline" href={wa('Hello TIMTIML! I would like to talk about a project.', contact.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp us</a>}
          {contact.email && <a className="btn btn-outline" href={`mailto:${contact.email}`}>Email us</a>}
        </div>
      </section>
    </>
  );
}
