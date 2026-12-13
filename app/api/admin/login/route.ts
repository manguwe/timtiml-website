import { adminConfigured, checkCredentials, clientIp, fail, isAdmin, json, loginCookie, logoutCookie, sameOrigin, tooMany } from '@/lib/server/admin-auth';
import { clearFailures, recordFailure } from '@/lib/server/lockout';
import { twoFactorOn } from '@/lib/server/totp';

export const runtime = 'nodejs';

/** Is this browser already logged in? (Also tells the login screen whether to ask for a 2-factor code.) */
export async function GET(req: Request) {
  return json({ admin: isAdmin(req), configured: adminConfigured(), twoFactor: twoFactorOn() }, 200, { 'Cache-Control': 'no-store' });
}

export async function POST(req: Request) {
  if (!adminConfigured()) return fail(503, 'Admin is not set up yet: add ADMIN_SECRET (8+ characters) in Vercel → Settings → Environment Variables.');
  if (!sameOrigin(req)) return fail(403, 'Blocked: this request did not come from the admin page.');
  if (tooMany(`login:${clientIp(req)}`, 8, 10 * 60_000)) return fail(429, 'Too many attempts. Please wait a few minutes.');
  let password = '';
  let code = '';
  try {
    const b = (await req.json()) as { password?: unknown; code?: unknown };
    password = String(b.password ?? '');
    code = String(b.code ?? '');
  } catch {
    /* fall through to "wrong password" */
  }
  const result = await checkCredentials(password, code);
  if (!result.ok) {
    if (result.status === 401) await recordFailure();
    return fail(result.status, result.error);
  }
  await clearFailures();
  return json({ ok: true }, 200, { 'Set-Cookie': loginCookie(), 'Cache-Control': 'no-store' });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Blocked.');
  return json({ ok: true }, 200, { 'Set-Cookie': logoutCookie() });
}
