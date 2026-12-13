import { del, list, put } from '@vercel/blob';
import { blobToken } from './blob-token';

/**
 * Remembers failed password attempts in storage (not just in memory), so an attacker can't get fresh attempts
 * by hitting a different server instance. After MAX failures within WINDOW the login/vault stays locked until the
 * oldest of those failures is older than WINDOW. Works for the whole site, not per IP (IPs are easy to change).
 */
const PREFIX = 'portfolio/lock';
const WINDOW = 15 * 60_000;
const MAX = 8;

interface State { fails: number[]; urls: string[] }

async function read(): Promise<State> {
  const { blobs } = await list({ prefix: PREFIX, limit: 20, token: blobToken() });
  if (!blobs.length) return { fails: [], urls: [] };
  const newest = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0];
  const res = await fetch(newest.url, { cache: 'no-store' });
  const data = res.ok ? ((await res.json()) as { fails?: number[] }) : {};
  const now = Date.now();
  return { fails: (Array.isArray(data.fails) ? data.fails : []).filter((t) => typeof t === 'number' && now - t < WINDOW), urls: blobs.map((b) => b.url) };
}

export interface LockStatus { locked: boolean; retryAfterSec: number; fails: number }

/** If storage is unavailable this reports "not locked" (the in-memory limiter still applies) so the owner is never locked out by an outage. */
export async function lockStatus(): Promise<LockStatus> {
  try {
    const { fails } = await read();
    if (fails.length < MAX) return { locked: false, retryAfterSec: 0, fails: fails.length };
    const oldest = Math.min(...fails);
    return { locked: true, retryAfterSec: Math.max(1, Math.ceil((oldest + WINDOW - Date.now()) / 1000)), fails: fails.length };
  } catch {
    return { locked: false, retryAfterSec: 0, fails: 0 };
  }
}

export async function recordFailure(): Promise<void> {
  try {
    const { fails, urls } = await read();
    await put(`${PREFIX}.json`, JSON.stringify({ fails: [...fails, Date.now()] }), { access: 'public', addRandomSuffix: true, contentType: 'application/json', token: blobToken() });
    if (urls.length) await del(urls, { token: blobToken() }).catch(() => undefined);
  } catch {
    /* storage down: the in-memory limiter is the fallback */
  }
}

export async function clearFailures(): Promise<void> {
  try {
    const { blobs } = await list({ prefix: PREFIX, limit: 20, token: blobToken() });
    if (blobs.length) await del(blobs.map((b) => b.url), { token: blobToken() });
  } catch {
    /* ignore */
  }
}
