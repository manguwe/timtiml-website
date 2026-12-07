import type { Metadata } from 'next';
import { formatDate } from '@/components/site/RichText';
import { Section, SectionHeader } from '@/components/site/Section';
import { getSite } from '@/lib/portfolio';
import { STATUS_GROUPS, type Release } from '@/lib/site-content';

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
const dl = (u: string) => `${u}${u.includes('?') ? '&' : '?'}download=1`;

/** Download box for an app project. It fills itself in whenever a new build is published automatically. */
function AppDownload({ builds }: { builds: Release[] }) {
  const [latest, ...older] = builds;
  if (!latest) return <div className="app-box app-box-empty">📲 App download coming soon</div>;
  return (
    <div className="app-box">
      <div className="app-box-head">
        <div>
          <div className="app-box-title">📲 Download the app</div>
          <div className="app-box-meta">Version {latest.version} · {formatDate(latest.publishedAt.slice(0, 10))} · {mb(latest.size)}</div>
        </div>
        <a className="app-download-btn" href={dl(latest.url)} rel="noopener">⬇ Download {latest.platform === 'android' ? 'APK' : 'app'}</a>
      </div>
      {latest.notes && <p className="app-notes">{latest.notes}</p>}
      {latest.platform === 'android' && (
        <details className="app-details">
          <summary>How to install on Android</summary>
          <ol>
            <li>Tap <strong>Download</strong> and open the file when it finishes.</li>
            <li>If asked, allow your browser to <strong>install unknown apps</strong> (Settings → Apps → Special access).</li>
            <li>Tap <strong>Install</strong>. Updating later? Just install the newer file over the old one — your data stays.</li>
          </ol>
        </details>
      )}
      {latest.sha256 && (
        <details className="app-details">
          <summary>Verify the download (SHA-256)</summary>
          <code className="app-hash">{latest.sha256}</code>
        </details>
      )}
      {older.length > 0 && (
        <details className="app-details">
          <summary>Earlier versions ({older.length})</summary>
          <ul className="app-older">
            {older.map((r) => (
              <li key={r.id}><a href={dl(r.url)} rel="noopener">Version {r.version}</a> <span>· {formatDate(r.publishedAt.slice(0, 10))} · {mb(r.size)}</span></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export const metadata: Metadata = {
  title: 'Projects & Innovations',
  description: 'Projects by Anotida Manguwe, clearly marked as live, in development, planned or exploring.',
  alternates: { canonical: '/projects' },
};

export default async function ProjectsPage() {
  const { content, releases } = await getSite();
  return (
    <Section id="projects">
      <SectionHeader label="Projects & Innovations">What I&apos;ve <span>Built</span></SectionHeader>
      <p className="about-text">Each project is labelled honestly: live, in development, planned, or an area I keep exploring.</p>
      {STATUS_GROUPS.map((g) => {
        const projects = content.projects.filter((p) => p.status === g.status);
        if (!projects.length) return null;
        return (
          <div key={g.status} className="project-group">
            <div className="cert-section-title">{g.title}</div>
            <div className="projects-grid">
              {projects.map((p) => (
                <div className="project-card" key={p.id}>
                  <div className="project-thumb">
                    {p.icon}
                    <div className="project-tag">{p.status}</div>
                  </div>
                  <div className="project-body">
                    <div className="project-title">{p.title}</div>
                    {p.role && <div className="project-role">Role: {p.role}{p.collaborator ? ` · with ${p.collaborator}` : ''}</div>}
                    <div className="project-desc">{p.desc}</div>
                    {p.features.length > 0 && (
                      <ul className="project-features">
                        {p.features.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    )}
                    {p.appId && <AppDownload builds={releases.filter((r) => r.app === p.appId)} />}
                    {p.meta.length > 0 && (
                      <div className="project-meta">
                        {p.meta.map((m) => (
                          <span className="cert-tag" key={m}>{m}</span>
                        ))}
                      </div>
                    )}
                    {p.links.length > 0 && (
                      <div className="project-links">
                        {p.links.map((l, i) => (
                          <a key={l.label + l.href} className={`project-link ${i === 0 && p.status === 'Live' ? 'live' : 'code'}`} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </Section>
  );
}
