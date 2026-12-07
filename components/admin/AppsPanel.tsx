'use client';

import { useState } from 'react';
import type { Release } from '@/lib/site-content';

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

/** Published app builds (added automatically by GitHub Actions) + what to set up so it keeps working. */
export function AppsPanel({ releases, tokenSet, onChanged }: { releases: Release[]; tokenSet: boolean; onChanged: () => Promise<void> }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const site = typeof window === 'undefined' ? '' : window.location.origin;
  const apps = [...new Set(releases.map((r) => r.app))];

  async function remove(r: Release) {
    if (!confirm(`Delete version ${r.version} of ${r.app}? The download file is removed too.`)) return;
    const res = await fetch(`/api/admin/release?id=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
    if (!res.ok) return setMsg({ ok: false, text: 'Could not delete.' });
    await onChanged();
    setMsg({ ok: true, text: 'Deleted.' });
  }

  return (
    <div className="admin-section">
      <h2>📲 App downloads</h2>
      <p className="admin-lead">When your GitHub Actions build succeeds, it uploads the app here by itself. The new version then appears on the <strong>Projects</strong> page under the project that has the same <strong>App ID</strong> (set it in <em>Website text → Projects</em>). You don&apos;t upload anything by hand.</p>

      <div className={`banner ${tokenSet ? 'good' : 'bad'}`}>
        {tokenSet ? '✅ Publishing is switched on (RELEASE_TOKEN is set).' : '⚠️ Publishing is not switched on yet: add RELEASE_TOKEN (a random 30+ character string) in Vercel → Settings → Environment Variables, then Redeploy.'}
      </div>

      <div className="edit-card">
        <div className="edit-card-head"><strong>⚙️ Set-up values for GitHub</strong></div>
        <p className="admin-hint">In your app&apos;s GitHub repo → Settings → Secrets and variables → Actions, add these secrets:</p>
        <ul className="picked">
          <li><span>SITE_URL</span><input readOnly value={site} /></li>
          <li><span>RELEASE_TOKEN</span><input readOnly value="the same value you put in Vercel" /></li>
          <li><span>BLOB_READ_WRITE_TOKEN</span><input readOnly value="your Blob key (Vercel → Storage → your store → .env.local tab)" /></li>
        </ul>
        <p className="admin-hint">Then copy the files from the <code>ci-templates</code> folder of this website project into your app repo. The guide inside that folder has every step.</p>
      </div>

      {msg && <p className={`admin-hint ${msg.ok ? 'admin-ok' : 'admin-error'}`}>{msg.ok ? '✅ ' : '❌ '}{msg.text}</p>}
      {releases.length === 0 && <p className="empty-line">No builds published yet. After your first successful workflow run, it appears here.</p>}
      {apps.map((app) => (
        <div key={app}>
          <h3 className="admin-sub">{app}</h3>
          {releases.filter((r) => r.app === app).map((r, i) => (
            <div className="edit-card" key={r.id}>
              <div className="edit-card-head">
                <strong>Version {r.version} {i === 0 && <span className="admin-ok">· latest</span>} <span className="admin-hint">· {new Date(r.publishedAt).toLocaleString()} · {mb(r.size)} · {r.platform}</span></strong>
                <div className="row-actions">
                  <a className="mini ghost vault-link" href={r.url} target="_blank" rel="noopener noreferrer">Open</a>
                  <button type="button" className="mini danger" onClick={() => remove(r)}>Delete</button>
                </div>
              </div>
              {r.notes && <p className="admin-hint">{r.notes}</p>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
