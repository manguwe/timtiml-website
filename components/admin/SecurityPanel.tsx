'use client';

import { useState } from 'react';

interface Props { twoFactor: boolean; weakSecret: boolean; releaseTokenSet: boolean; storageOk: boolean }

const Row = ({ good, title, children }: { good: boolean; title: string; children: React.ReactNode }) => (
  <div className={`banner ${good ? 'good' : 'bad'}`}>
    <strong>{good ? '✅' : '⚠️'} {title}</strong>
    <div>{children}</div>
  </div>
);

/** Plain-language security checklist + a helper to switch on two-factor login. */
export function SecurityPanel({ twoFactor, weakSecret, releaseTokenSet, storageOk }: Props) {
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [error, setError] = useState('');

  async function newKey() {
    setError('');
    const res = await fetch('/api/admin/security', { method: 'POST' });
    const d = (await res.json().catch(() => ({}))) as { secret?: string; uri?: string; error?: string };
    if (!res.ok || !d.secret || !d.uri) return setError(d.error ?? 'Could not make a key.');
    setSetup({ secret: d.secret, uri: d.uri });
  }

  return (
    <div className="admin-section">
      <h2>🛡️ Security</h2>
      <p className="admin-lead">A quick health check of the things that protect this admin area.</p>

      <Row good={twoFactor} title={twoFactor ? 'Two-factor login is ON' : 'Two-factor login is OFF — switch it on'}>
        {twoFactor
          ? 'Logging in needs your password AND a 6-digit code from your phone. Even if someone learns your password they cannot get in.'
          : 'Add a 6-digit code from your phone to the login. This is the single best protection for the admin — use the steps below.'}
      </Row>
      <Row good={!weakSecret} title={weakSecret ? 'Your admin password is short' : 'Your admin password length is good'}>
        {weakSecret ? 'Use 14+ characters (a few random words joined together works well). In Vercel, change ADMIN_SECRET and Redeploy. Note: changing it logs you out, and the vault can only be opened again if you had set VAULT_KEY first.' : 'It is also the key that encrypts your vault, so keep it long and private.'}
      </Row>
      <Row good={storageOk} title={storageOk ? 'File storage is healthy' : 'File storage needs attention'}>
        {storageOk ? 'Saving works, and the site never overwrites your data if it cannot read it.' : 'See the red box at the top of the page.'}
      </Row>
      <Row good title={releaseTokenSet ? 'App publishing key is set' : 'App publishing is switched off (optional)'}>
        {releaseTokenSet ? 'RELEASE_TOKEN can only add an app build to the website — nothing else.' : 'Add RELEASE_TOKEN in Vercel only when you set up app publishing.'}
      </Row>

      <div className="edit-card">
        <div className="edit-card-head"><strong>📱 Switch on two-factor login</strong></div>
        <ol className="admin-steps">
          <li>Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or Authy).</li>
          <li>Open the <strong>Keys &amp; secrets</strong> tab and unlock the vault (this proves it&apos;s really you), then come back here and press the button below.</li>
          <li>In the app choose <em>Add account → Enter a setup key</em>, type any name, paste the key, and pick <em>Time based</em>.</li>
          <li>In Vercel → Settings → Environment Variables add <code>ADMIN_TOTP_SECRET</code> with that same key, then <strong>Redeploy</strong>.</li>
          <li>From then on the login page also asks for the 6-digit code. Lost your phone? Delete <code>ADMIN_TOTP_SECRET</code> in Vercel and redeploy — that turns it off.</li>
        </ol>
        <button type="button" onClick={newKey}>{twoFactor ? 'Make a new key (replace the current one)' : 'Make my 2-factor key'}</button>
        {error && <p className="admin-hint admin-error">{error}</p>}
        {setup && (
          <div className="field">
            <label>Your setup key (shown once — copy it now)</label>
            <code className="vault-value">{setup.secret}</code>
            <small>Or open this on your phone: <a className="cv-link" href={setup.uri}>add to authenticator</a></small>
          </div>
        )}
      </div>

      <div className="edit-card">
        <div className="edit-card-head"><strong>✅ Good habits</strong></div>
        <ul className="admin-steps">
          <li>Turn on two-step login for your <strong>GitHub</strong> and <strong>Vercel</strong> accounts — they hold the keys to this site.</li>
          <li>Never share your admin password, <code>RELEASE_TOKEN</code> or Blob key. Never paste them into chats or screenshots.</li>
          <li>Log out on shared computers. A login lasts 24 hours; the vault re-locks after 15 minutes.</li>
          <li>In Vercel → Firewall, add a rate-limit rule for <code>/api/*</code> and keep Attack Challenge Mode ready if the site is ever attacked.</li>
          <li>Accept the weekly update pull requests from Dependabot on GitHub — they patch security holes in the tools the site uses.</li>
        </ul>
      </div>
    </div>
  );
}
