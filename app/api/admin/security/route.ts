import { adminWrite, fail, isVaultOpen, json, secretIsWeak } from '@/lib/server/admin-auth';
import { generateTotpSecret, otpauthUri, twoFactorOn } from '@/lib/server/totp';

export const runtime = 'nodejs';

/** Status for the Security tab. */
export async function GET(req: Request) {
  const denied = adminWrite(req);
  if (denied) return denied;
  return json({ twoFactor: twoFactorOn(), weakSecret: secretIsWeak() }, 200, { 'Cache-Control': 'no-store' });
}

/**
 * Makes a NEW random 2-factor key and shows it once. Nothing is saved: you put it in your authenticator app and in
 * Vercel (ADMIN_TOTP_SECRET). Needs the vault password step first, so a stolen login alone can't do this.
 */
export async function POST(req: Request) {
  const denied = adminWrite(req);
  if (denied) return denied;
  if (!isVaultOpen(req)) return fail(403, 'Open the Keys & secrets vault first (it asks for your password again), then try again.', { locked: true });
  const secret = generateTotpSecret();
  return json({ secret, uri: otpauthUri(secret) }, 200, { 'Cache-Control': 'no-store' });
}
