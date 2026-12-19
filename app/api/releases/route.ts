import { randomUUID } from 'node:crypto';
import { list } from '@vercel/blob';
import { revalidatePath } from 'next/cache';
import { deleteFiles, loadDoc, updateDoc } from '@/lib/portfolio';
import type { Release } from '@/lib/site-content';
import { clientIp, fail, json, safeEqual, tooMany } from '@/lib/server/admin-auth';
import { blobToken } from '@/lib/server/blob-token';

export const runtime = 'nodejs';

const KEEP_PER_APP = 10;
const PLATFORMS = ['android', 'ios', 'windows', 'macos', 'linux', 'other'];

/**
 * GET  /api/releases?app=tim-pos  → the newest build (public — the app itself can call this to check for updates)
 * POST /api/releases              → register a new build. Only GitHub Actions can do this: it must send
 *                                   "Authorization: Bearer <RELEASE_TOKEN>" (a separate secret that can do nothing else).
 */
export async function GET(req: Request) {
  const app = new URL(req.url).searchParams.get('app') ?? '';
  try {
    const releases = (await loadDoc()).releases.filter((r) => r.app === app).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    const latest = releases[0];
    return json(
      latest ? { latest: { version: latest.version, url: latest.url, notes: latest.notes, size: latest.size, sha256: latest.sha256, publishedAt: latest.publishedAt, build: latest.build ?? 0, minBuild: latest.minBuild ?? 0 } } : { latest: null },
      200,
      { 'Cache-Control': 'public, max-age=60' },
    );
  } catch {
    return json({ latest: null });
  }
}

/** The file must live in OUR storage, inside portfolio/releases/ — so the token can never be used to advertise an outside link. */
async function isOurFile(raw: string): Promise<boolean> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' || !u.pathname.startsWith('/portfolio/releases/')) return false;
  if (u.hostname.endsWith('.public.blob.vercel-storage.com')) return true;
  try {
    const { blobs } = await list({ limit: 1, token: blobToken() });
    return blobs.some((b) => new URL(b.url).hostname === u.hostname);
  } catch {
    return false;
  }
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(req: Request) {
  const expected = process.env.RELEASE_TOKEN ?? '';
  if (expected.length < 20) return fail(503, 'Publishing is not set up: add RELEASE_TOKEN (20+ characters) in Vercel → Environment Variables, then redeploy.');
  if (tooMany(`release:${clientIp(req)}`, 30, 10 * 60_000)) return fail(429, 'Too many requests.');
  const given = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!safeEqual(given, expected)) return fail(401, 'Wrong release token.');

  let b: Record<string, unknown> = {};
  try {
    b = await req.json();
  } catch {
    return fail(400, 'Bad request.');
  }
  const app = text(b.app, 40).toLowerCase();
  const version = text(b.version, 40);
  const url = text(b.url, 600);
  const size = Number(b.size);
  const sha = text(b.sha256, 64).toLowerCase();
  const platform = PLATFORMS.includes(String(b.platform)) ? String(b.platform) : 'android';
  const build = Math.max(0, Math.floor(Number(b.build) || 0));
  const minBuild = Math.max(0, Math.floor(Number(b.minBuild) || 0));
  if (!/^[a-z0-9-]{1,40}$/.test(app)) return fail(400, 'app must be letters, numbers and dashes (e.g. tim-pos).');
  if (!version) return fail(400, 'version is required.');
  if (!Number.isFinite(size) || size <= 0 || size > 600 * 1024 * 1024) return fail(400, 'size is missing or too large.');
  if (sha && !/^[0-9a-f]{64}$/.test(sha)) return fail(400, 'sha256 must be 64 hex characters.');
  if (!(await isOurFile(url))) return fail(400, 'url must be a file uploaded to this site\'s Blob storage under portfolio/releases/.');

  const release: Release = { id: randomUUID(), app, version, notes: text(b.notes, 2000), url, size: Math.round(size), sha256: sha, platform, publishedAt: new Date().toISOString(), ...(build ? { build } : {}), ...(minBuild ? { minBuild } : {}) };
  const removed: string[] = [];
  try {
    await updateDoc((doc) => {
      const same = doc.releases.filter((r) => r.app === app).sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
      const drop = new Set(same.slice(KEEP_PER_APP - 1).map((r) => r.id)); // keep only the newest builds
      removed.push(...same.filter((r) => drop.has(r.id)).map((r) => r.url));
      return { ...doc, releases: [release, ...doc.releases.filter((r) => !drop.has(r.id))] };
    });
    await deleteFiles(removed);
    revalidatePath('/', 'layout');
    return json({ ok: true, id: release.id });
  } catch {
    return fail(503, 'Could not save the release. Is the Blob store connected?');
  }
}
