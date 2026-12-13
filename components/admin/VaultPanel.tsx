'use client';

import { useCallback, useEffect, useState } from 'react';

const KINDS = [
  { value: 'api-key', label: '🔑 API key' },
  { value: 'secret-key', label: '🔒 Secret key' },
  { value: 'public-key', label: '🔓 Public key' },
  { value: 'account-id', label: '🆔 Account ID' },
  { value: 'url', label: '🌐 Website / URL' },
  { value: 'login', label: '👤 Login' },
  { value: 'other', label: '📝 Other' },
] as const;
type Kind = (typeof KINDS)[number]['value'];

interface Row { id: string; label: string; kind: Kind; service: string; note: string; masked: string; updatedAt: string }
interface Draft { id?: string; label: string; kind: Kind; service: string; value: string; note: string }
const blank: Draft = { label: '', kind: 'api-key', service: '', value: '', note: '' };
const kindLabel = (k: string) => KINDS.find((x) => x.value === k)?.label ?? k;

/** Private notebook for keys and IDs. Needs the password again; shows values only when you press Reveal. */
export function VaultPanel() {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [twoFactor, setTwoFactor] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [shown, setShown] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showValue, setShowValue] = useState(false);
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = (text: string) => setMsg({ ok: false, text });

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/vault');
    const d = (await res.json().catch(() => ({}))) as { entries?: Row[]; error?: string; locked?: boolean };
    if (res.status === 403 && d.locked) {
      setState('locked');
      return;
    }
    if (!res.ok) {
      setState('open');
      fail(d.error ?? 'Could not load the vault.');
      return;
    }
    setRows(d.entries ?? []);
    setState('open');
  }, []);

  useEffect(() => {
    fetch('/api/admin/vault/unlock')
      .then((r) => r.json())
      .then((d: { open?: boolean; twoFactor?: boolean }) => {
        setTwoFactor(!!d.twoFactor);
        return d.open ? load() : setState('locked');
      })
      .catch(() => setState('locked'));
  }, [load]);

  async function unlock() {
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/vault/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, code }) });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? 'Could not open the vault.');
      setPassword('');
      setCode('');
      await load();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Could not open the vault.');
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    await fetch('/api/admin/vault/unlock', { method: 'DELETE' });
    setShown({});
    setRows([]);
    setDraft(null);
    setState('locked');
  }

  async function fetchValue(id: string): Promise<string | null> {
    const res = await fetch(`/api/admin/vault?id=${encodeURIComponent(id)}`);
    const d = (await res.json().catch(() => ({}))) as { entry?: { value: string }; error?: string; locked?: boolean };
    if (res.status === 403 && d.locked) {
      setState('locked');
      return null;
    }
    if (!res.ok || !d.entry) {
      fail(d.error ?? 'Could not read that entry.');
      return null;
    }
    return d.entry.value;
  }

  async function reveal(id: string) {
    if (id in shown) return setShown(({ [id]: _gone, ...rest }) => rest);
    const v = await fetchValue(id);
    if (v !== null) setShown((s) => ({ ...s, [id]: v }));
  }

  async function copy(id: string) {
    const v = shown[id] ?? (await fetchValue(id));
    if (v === null) return;
    try {
      await navigator.clipboard.writeText(v);
      setMsg({ ok: true, text: 'Copied to your clipboard.' });
    } catch {
      fail('Your browser blocked copying — use Reveal and copy by hand.');
    }
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/vault', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) });
      const d = (await res.json().catch(() => ({}))) as { error?: string; locked?: boolean };
      if (res.status === 403 && d.locked) return setState('locked');
      if (!res.ok) throw new Error(d.error ?? 'Could not save.');
      setDraft(null);
      setShown({});
      await load();
      setMsg({ ok: true, text: 'Saved (encrypted).' });
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(r: Row) {
    if (!confirm(`Delete “${r.label}”? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/vault?id=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
    if (!res.ok) return fail('Could not delete.');
    setShown(({ [r.id]: _gone, ...rest }) => rest);
    await load();
    setMsg({ ok: true, text: 'Deleted.' });
  }

  const visible = rows.filter((r) => `${r.label} ${r.service} ${r.note} ${r.kind}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="admin-section">
      <h2>🔐 Keys &amp; secrets</h2>
      <p className="admin-lead">A private notebook for API keys, secret keys, public keys, account IDs and website links. Everything is <strong>encrypted</strong> before it is saved and only opens with your password. It re-locks itself after 15 minutes.</p>

      {state === 'checking' && <p className="admin-hint">Checking…</p>}

      {state === 'locked' && (
        <div className="edit-card">
          <div className="edit-card-head"><strong>🔒 The vault is locked</strong></div>
          {twoFactor && <p className="admin-hint">Use a fresh 6-digit code — if you just logged in, wait until the number in your app changes.</p>}
          <div className="auth-box">
            <input type="password" placeholder="Enter your admin password again" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && password && unlock()} />
            {twoFactor && <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && password && unlock()} />}
            <button type="button" disabled={busy || !password} onClick={unlock}>Open vault</button>
          </div>
          {msg && <p className={`admin-hint ${msg.ok ? 'admin-ok' : 'admin-error'}`}>{msg.text}</p>}
        </div>
      )}

      {state === 'open' && (
        <>
          <div className="upload-row">
            <button type="button" onClick={() => { setDraft({ ...blank }); setShowValue(false); setMsg(null); }}>➕ Add an entry</button>
            <input type="text" placeholder="Search by name, website or note…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            <a className="mini ghost vault-link" href="/api/admin/vault?export=1">⬇ Backup (JSON)</a>
            <button type="button" className="mini ghost" onClick={lock}>🔒 Lock now</button>
          </div>
          {msg && <p className={`admin-hint ${msg.ok ? 'admin-ok' : 'admin-error'}`}>{msg.ok ? '✅ ' : '❌ '}{msg.text}</p>}

          {draft && (
            <div className="edit-card">
              <div className="edit-card-head"><strong>{draft.id ? '✏️ Edit entry' : '➕ New entry'}</strong><button type="button" className="mini ghost" onClick={() => setDraft(null)}>Cancel</button></div>
              <div className="grid2">
                <div className="field"><label>Name</label><input type="text" value={draft.label} placeholder="e.g. Groq API key" onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></div>
                <div className="field">
                  <label>Type</label>
                  <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Kind })}>
                    {KINDS.map((k) => (
                      <option key={k.value} value={k.value}>{k.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="field"><label>Website / service</label><input type="text" value={draft.service} placeholder="e.g. Supabase" onChange={(e) => setDraft({ ...draft, service: e.target.value })} /></div>
              <div className="field">
                <label>Value</label>
                <div className="list-row">
                  <input type={showValue ? 'text' : 'password'} autoComplete="off" value={draft.value} placeholder={draft.id ? 'Leave empty to keep the current value' : 'Paste the key, ID or link'} onChange={(e) => setDraft({ ...draft, value: e.target.value })} />
                  <button type="button" className="mini ghost" onClick={() => setShowValue((v) => !v)}>{showValue ? 'Hide' : 'Show'}</button>
                </div>
              </div>
              <div className="field"><label>Note (optional)</label><textarea value={draft.note} placeholder="Where it's used, when it expires…" onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></div>
              <button type="button" disabled={busy || !draft.label.trim()} onClick={save}>{busy ? 'Saving…' : 'Save (encrypted)'}</button>
            </div>
          )}

          {visible.length === 0 && !draft && <p className="empty-line">{rows.length ? 'Nothing matches your search.' : 'No entries yet. Press “Add an entry”.'}</p>}
          {visible.map((r) => (
            <div className="edit-card" key={r.id}>
              <div className="edit-card-head">
                <strong>{r.label} <span className="admin-hint">· {kindLabel(r.kind)}{r.service ? ` · ${r.service}` : ''}</span></strong>
                <div className="row-actions">
                  <button type="button" className="mini ghost" onClick={() => reveal(r.id)}>{r.id in shown ? 'Hide' : 'Reveal'}</button>
                  <button type="button" className="mini ghost" onClick={() => copy(r.id)}>Copy</button>
                  <button type="button" className="mini ghost" onClick={() => { setDraft({ id: r.id, label: r.label, kind: r.kind, service: r.service, value: '', note: r.note }); setShowValue(false); setMsg(null); }}>Edit</button>
                  <button type="button" className="mini danger" onClick={() => remove(r)}>Delete</button>
                </div>
              </div>
              <code className="vault-value">{r.id in shown ? shown[r.id] || '(empty)' : r.masked || '(empty)'}</code>
              {r.note && <p className="admin-hint">{r.note}</p>}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
