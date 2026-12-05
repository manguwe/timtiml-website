import { createCipheriv, createDecipheriv, randomBytes, randomUUID, scrypt } from 'node:crypto';
import { del, list, put } from '@vercel/blob';
import { blobToken } from './blob-token';

/**
 * Private notebook for API keys, secret keys, account IDs, URLs and logins.
 *
 * Everything is encrypted (AES-256-GCM) BEFORE it is saved, with a key made from your password (VAULT_KEY if you set it,
 * otherwise ADMIN_SECRET). The saved file is unreadable without that password — even though Blob files have web addresses.
 * It is kept in its own file, never mixed with the public site data.
 */

export const KINDS = ['api-key', 'secret-key', 'public-key', 'account-id', 'url', 'login', 'other'] as const;
export type VaultKind = (typeof KINDS)[number];

export interface VaultEntry {
  id: string;
  label: string;
  kind: VaultKind;
  /** The website or service this belongs to, e.g. "Vercel". */
  service: string;
  /** The secret value itself (or the ID / URL). */
  value: string;
  note: string;
  updatedAt: string;
}

export class VaultKeyError extends Error {}

const PREFIX = 'portfolio/vault';
const keyMaterial = () => process.env.VAULT_KEY || process.env.ADMIN_SECRET || '';

const deriveKey = (salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(keyMaterial(), salt, 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );

async function encrypt(entries: VaultEntry[]): Promise<string> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', await deriveKey(salt), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify({ entries }), 'utf8'), cipher.final()]);
  return JSON.stringify({ v: 1, salt: salt.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') });
}

async function decrypt(file: string): Promise<VaultEntry[]> {
  try {
    const f = JSON.parse(file) as { salt: string; iv: string; tag: string; data: string };
    const decipher = createDecipheriv('aes-256-gcm', await deriveKey(Buffer.from(f.salt, 'base64')), Buffer.from(f.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(f.tag, 'base64'));
    const plain = Buffer.concat([decipher.update(Buffer.from(f.data, 'base64')), decipher.final()]).toString('utf8');
    const entries = (JSON.parse(plain) as { entries?: VaultEntry[] }).entries;
    return Array.isArray(entries) ? entries : [];
  } catch {
    throw new VaultKeyError('The vault was saved with a different password, so it cannot be opened now.');
  }
}

export async function readVault(): Promise<{ entries: VaultEntry[]; urls: string[] }> {
  const { blobs } = await list({ prefix: PREFIX, limit: 100, token: blobToken() });
  if (!blobs.length) return { entries: [], urls: [] };
  const newest = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0];
  const res = await fetch(newest.url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not read the vault file.');
  return { entries: await decrypt(await res.text()), urls: blobs.map((b) => b.url) };
}

/** Save a change: writes a NEW encrypted file, then removes the old one(s). */
export async function updateVault(change: (entries: VaultEntry[]) => VaultEntry[]): Promise<VaultEntry[]> {
  const { entries, urls } = await readVault();
  const next = change(entries);
  await put(`${PREFIX}.json`, await encrypt(next), { access: 'public', addRandomSuffix: true, contentType: 'application/json', token: blobToken() });
  if (urls.length) await del(urls, { token: blobToken() }).catch(() => undefined);
  return next;
}

const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function cleanEntry(input: unknown, existing?: VaultEntry): Omit<VaultEntry, 'id' | 'updatedAt'> | null {
  const o = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const label = s(o.label, 100);
  if (!label) return null;
  const kind = (KINDS as readonly string[]).includes(String(o.kind)) ? (o.kind as VaultKind) : 'other';
  const value = s(o.value, 4000) || existing?.value || ''; // empty value on edit = keep the old one
  return { label, kind, service: s(o.service, 100), value, note: s(o.note, 1000) };
}

export const newId = () => randomUUID();

/** What the list screen sees: never the full value. */
export function mask(v: string): string {
  if (!v) return '';
  return v.length > 8 ? `••••••••${v.slice(-4)}` : '••••••••';
}
