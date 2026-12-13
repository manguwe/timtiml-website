import { checkCredentials, clientIp, fail, isAdmin, isVaultOpen, json, sameOrigin, tooMany, vaultCookie, vaultLockCookie } from '@/lib/server/admin-auth';
import { clearFailures, recordFailure } from '@/lib/server/lockout';
import { twoFactorOn } from '@/lib/server/totp';

export const runtime = 'nodejs';

/** Is the vault open right now? */
export async function GET(req: Request) {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  return json({ open: isVaultOpen(req), twoFactor: twoFactorOn() }, 200, { 'Cache-Control': 'no-store' });
}

/** Opening the vault asks for the password (and 2-factor code) AGAIN, on top of being logged in. It re-locks after 15 minutes. */
export async function POST(req: Request) {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  if (!sameOrigin(req)) return fail(403, 'Blocked: this request did not come from the admin page.');
  if (tooMany(`vault:${clientIp(req)}`, 6, 10 * 60_000)) return fail(429, 'Too many attempts. Please wait a few minutes.');
  let password = '';
  let code = '';
  try {
    const b = (await req.json()) as { password?: unknown; code?: unknown };
    password = String(b.password ?? '');
    code = String(b.code ?? '');
  } catch {
    /* fall through */
  }
  const result = await checkCredentials(password, code);
  if (!result.ok) {
    if (result.status === 401) await recordFailure();
    return fail(result.status, result.error);
  }
  await clearFailures();
  return json({ ok: true }, 200, { 'Set-Cookie': vaultCookie(), 'Cache-Control': 'no-store' });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Blocked.');
  return json({ ok: true }, 200, { 'Set-Cookie': vaultLockCookie() });
}
