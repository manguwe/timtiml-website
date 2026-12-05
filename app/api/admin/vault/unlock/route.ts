import { clientIp, fail, isAdmin, isVaultOpen, json, passwordOk, tooMany, vaultCookie, vaultLockCookie } from '@/lib/server/admin-auth';

export const runtime = 'nodejs';

/** Is the vault open right now? */
export async function GET(req: Request) {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  return json({ open: isVaultOpen(req) }, 200, { 'Cache-Control': 'no-store' });
}

/** Opening the vault asks for the password again (on top of being logged in). It re-locks after 15 minutes. */
export async function POST(req: Request) {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  if (tooMany(`vault:${clientIp(req)}`, 6, 10 * 60_000)) return fail(429, 'Too many attempts. Please wait a few minutes.');
  let password = '';
  try {
    password = String(((await req.json()) as { password?: unknown }).password ?? '');
  } catch {
    /* fall through */
  }
  if (!passwordOk(password)) return fail(401, 'Wrong password.');
  return json({ ok: true }, 200, { 'Set-Cookie': vaultCookie(), 'Cache-Control': 'no-store' });
}

export async function DELETE() {
  return json({ ok: true }, 200, { 'Set-Cookie': vaultLockCookie() });
}
