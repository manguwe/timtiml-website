import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'ttml_admin';
const VAULT_COOKIE = 'ttml_vault';
const TTL = 60 * 60 * 24 * 7; // admin login lasts 7 days
const VAULT_TTL = 60 * 15; // the vault re-locks itself after 15 minutes

const secret = () => process.env.ADMIN_SECRET ?? '';
const sign = (data: string) => createHmac('sha256', secret()).update(data).digest('base64url');

export function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

/** The admin password is ADMIN_SECRET. It must be set (8+ characters) or admin stays locked. */
export const adminConfigured = () => secret().length >= 8;

export function passwordOk(given: string): boolean {
  return adminConfigured() && safeEqual(given, secret());
}

function token(kind: 'admin' | 'vault', ttl: number): string {
  const body = Buffer.from(JSON.stringify({ k: kind, exp: Math.floor(Date.now() / 1000) + ttl })).toString('base64url');
  return `${body}.${sign(body)}`;
}

function valid(req: Request, name: string, kind: 'admin' | 'vault'): boolean {
  if (!adminConfigured()) return false;
  const raw = (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  const [body, sig] = (raw?.slice(name.length + 1) ?? '').split('.');
  if (!body || !sig || !safeEqual(sig, sign(body))) return false;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { k?: string; exp?: number };
    // Old admin cookies (before vault existed) had no "k" field — still accepted as admin.
    return (p.k === kind || (kind === 'admin' && p.k === undefined)) && typeof p.exp === 'number' && p.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

const flags = () => `Path=/; HttpOnly; SameSite=Strict${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

export const loginCookie = () => `${COOKIE}=${token('admin', TTL)}; ${flags()}; Max-Age=${TTL}`;
export const logoutCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
export const isAdmin = (req: Request) => valid(req, COOKIE, 'admin');

/** The vault needs the password AGAIN, and re-locks after 15 minutes. */
export const vaultCookie = () => `${VAULT_COOKIE}=${token('vault', VAULT_TTL)}; ${flags()}; Max-Age=${VAULT_TTL}`;
export const vaultLockCookie = () => `${VAULT_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
export const isVaultOpen = (req: Request) => isAdmin(req) && valid(req, VAULT_COOKIE, 'vault');

/* Tiny best-effort limiter (per server instance) to slow down password guessing. */
const hits = new Map<string, number[]>();
export function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}

export const json = (data: unknown, status = 200, headers?: Record<string, string>) => Response.json(data, { status, headers });
export const fail = (status: number, error: string, extra?: Record<string, unknown>) => Response.json({ error, ...extra }, { status });
export const clientIp = (req: Request) => (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
