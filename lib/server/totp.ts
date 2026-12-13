import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Two-factor codes (the 6-digit numbers in Google Authenticator, Microsoft Authenticator, Authy…). RFC 6238. */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text: string): Buffer | null {
  const clean = text.toUpperCase().replace(/[\s=-]/g, '');
  if (!clean || /[^A-Z2-7]/.test(clean)) return null;
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    value = (value << 5) | ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function hotp(secret: Buffer, counter: number, digits = 6): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', secret).update(msg).digest();
  const off = h[h.length - 1] & 15;
  const code = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(code % 10 ** digits).padStart(digits, '0');
}

/** The secret lives ONLY in the ADMIN_TOTP_SECRET environment variable (never in storage). */
export const totpSecret = (): Buffer | null => {
  const raw = process.env.ADMIN_TOTP_SECRET ?? '';
  const buf = raw ? base32Decode(raw) : null;
  return buf && buf.length >= 10 ? buf : null;
};
export const twoFactorOn = () => totpSecret() !== null;

const lastStep = new Map<string, number>(); // best-effort, per key: a code that was just used cannot be used again on this server instance

/**
 * Checks a code. With consume=false it only looks (nothing is marked as used) — so a login with a right code but a
 * wrong password does not burn the code. Call again with consume=true only after the whole login succeeded.
 */
export function verifyTotp(code: string, now = Date.now(), secret: Buffer | null = totpSecret(), consume = true): boolean {
  if (!secret || !/^\d{6}$/.test(code)) return false;
  const key = secret.toString('hex');
  const step = Math.floor(now / 30_000);
  for (const delta of [0, -1, 1]) {
    const s = step + delta;
    if (s <= (lastStep.get(key) ?? -1)) continue;
    if (timingSafeEqual(Buffer.from(hotp(secret, s)), Buffer.from(code))) {
      if (consume) lastStep.set(key, s);
      return true;
    }
  }
  return false;
}

export const generateTotpSecret = () => base32Encode(randomBytes(20));

export const otpauthUri = (secret: string, account = 'admin') =>
  `otpauth://totp/TIMTIML:${encodeURIComponent(account)}?secret=${secret}&issuer=TIMTIML&algorithm=SHA1&digits=6&period=30`;
