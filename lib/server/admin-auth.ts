import { createHmac, timingSafeEqual } from 'node:crypto';
import { lockStatus } from './lockout';
import { twoFactorOn, verifyTotp } from './totp';

const COOKIE = 'ttml_admin';
const VAULT_COOKIE = 'ttml_vault';
const TTL = 60 * 60 * 24; // an admin login lasts 24 hours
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

/** Browsers always say where a request came from. Anything state-changing that comes from another website is refused (CSRF). */
export function sameOrigin(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser callers (e.g. GitHub Actions) never carry a login cookie anyway
  try {
    return new URL(origin).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host'));
  } catch {
    return false;
  }
}

/** Use at the top of every admin handler that changes something: must be logged in AND from our own pages. */
export function adminWrite(req: Request): Response | null {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  if (!sameOrigin(req)) return fail(403, 'Blocked: this request did not come from the admin page.');
  return null;
}

/** Password (+ 2-factor code when ADMIN_TOTP_SECRET is set), with a lockout that survives server restarts. */
export async function checkCredentials(password: string, code: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const lock = await lockStatus();
  if (lock.locked) return { ok: false, status: 429, error: `Too many wrong attempts. Locked for about ${Math.ceil(lock.retryAfterSec / 60)} more minute(s).` };
  const clean = code.replace(/\s/g, '');
  const passwordGood = passwordOk(password);
  const codeGood = !twoFactorOn() || verifyTotp(clean, Date.now(), undefined, false); // look only — don't burn the code yet
  // Same message for a wrong password and a wrong code, so a guesser learns nothing.
  if (!passwordGood || !codeGood) return { ok: false, status: 401, error: twoFactorOn() ? 'Wrong password or code.' : 'Wrong password.' };
  if (twoFactorOn()) verifyTotp(clean); // success: now mark this code as used (no second use)
  return { ok: true };
}

/** A password shorter than 14 characters is easy to crack offline if the vault file is ever found. */
export const secretIsWeak = () => secret().length < 14;
