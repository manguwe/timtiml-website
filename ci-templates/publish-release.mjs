// Copy this file into your APP repo as  scripts/publish-release.mjs
// It uploads the built app file to your website's storage, then tells the website about the new version.
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { put } from '@vercel/blob';

const need = (name) => {
  const v = process.env[name];
  if (!v) { console.error(`Missing ${name}`); process.exit(1); }
  return v;
};

const SITE_URL = need('SITE_URL').replace(/\/+$/, '');
const RELEASE_TOKEN = need('RELEASE_TOKEN');
const BLOB_TOKEN = need('BLOB_READ_WRITE_TOKEN');
const APP_ID = need('APP_ID').toLowerCase();       // must match the "App ID" of the project on your website, e.g. tim-pos
const FILE = need('APP_FILE');                      // path to the built file, e.g. app/build/outputs/apk/release/app-release.apk
const VERSION = need('APP_VERSION');                // e.g. 1.4.0 or build number
const NOTES = process.env.RELEASE_NOTES ?? '';
const PLATFORM = process.env.APP_PLATFORM ?? 'android';

const data = readFileSync(FILE);
const size = statSync(FILE).size;
const sha256 = createHash('sha256').update(data).digest('hex');
console.log(`Uploading ${basename(FILE)} (${(size / 1048576).toFixed(1)} MB) …`);

const safe = VERSION.replace(/[^a-zA-Z0-9._-]/g, '-');
const ext = basename(FILE).includes('.') ? basename(FILE).split('.').pop() : 'bin';
const blob = await put(`portfolio/releases/${APP_ID}/${APP_ID}-${safe}.${ext}`, data, {
  access: 'public',
  addRandomSuffix: true,
  contentType: ext === 'apk' ? 'application/vnd.android.package-archive' : 'application/octet-stream',
  token: BLOB_TOKEN,
  multipart: size > 20 * 1024 * 1024,
});

const res = await fetch(`${SITE_URL}/api/releases`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${RELEASE_TOKEN}` },
  body: JSON.stringify({ app: APP_ID, version: VERSION, notes: NOTES, url: blob.url, size, sha256, platform: PLATFORM }),
});
const body = await res.text();
if (!res.ok) { console.error(`Website refused the release (${res.status}): ${body}`); process.exit(1); }
console.log(`✅ Published ${APP_ID} ${VERSION} to ${SITE_URL}`);
