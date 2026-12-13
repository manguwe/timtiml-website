import { fail, isAdmin, isVaultOpen, json, sameOrigin } from '@/lib/server/admin-auth';
import { blobToken, NO_STORAGE_MESSAGE } from '@/lib/server/blob-token';
import { cleanEntry, mask, newId, readVault, updateVault, VaultKeyError, type VaultEntry } from '@/lib/server/vault';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Every vault call needs: logged in + vault opened with the password in the last 15 minutes. */
function gate(req: Request): Response | null {
  if (!isAdmin(req)) return fail(401, 'Please log in.');
  if (req.method !== 'GET' && !sameOrigin(req)) return fail(403, 'Blocked: this request did not come from the admin page.');
  if (!isVaultOpen(req)) return fail(403, 'The vault is locked. Enter your password to open it.', { locked: true });
  if (!blobToken()) return fail(503, NO_STORAGE_MESSAGE);
  return null;
}

const problem = (e: unknown) => (e instanceof VaultKeyError ? fail(409, e.message, { keyMismatch: true }) : fail(503, 'Could not reach the vault storage. Try again in a moment.'));

/**
 * GET            → list (values are hidden: only the last 4 characters)
 * GET ?id=…      → one entry with its full value (the "Reveal" / "Copy" buttons)
 * GET ?export=1  → everything, as a file you can keep as a backup
 */
export async function GET(req: Request) {
  const blocked = gate(req);
  if (blocked) return blocked;
  const url = new URL(req.url);
  try {
    const { entries } = await readVault();
    const id = url.searchParams.get('id');
    if (id) {
      const found = entries.find((e) => e.id === id);
      return found ? json({ entry: found }, 200, NO_STORE) : fail(404, 'Not found.');
    }
    if (url.searchParams.get('export')) {
      return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), entries }, null, 2), {
        headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="vault-backup.json"', ...NO_STORE },
      });
    }
    return json({ entries: entries.map((e) => ({ ...e, value: '', masked: mask(e.value) })).sort((a, b) => a.label.localeCompare(b.label)) }, 200, NO_STORE);
  } catch (e) {
    return problem(e);
  }
}

/** Add or edit one entry. On edit, leaving the value empty keeps the old value. */
export async function POST(req: Request) {
  const blocked = gate(req);
  if (blocked) return blocked;
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Bad request.');
  }
  try {
    const result: { entry?: VaultEntry } = {};
    await updateVault((entries) => {
      const existing = typeof body.id === 'string' ? entries.find((e) => e.id === body.id) : undefined;
      const clean = cleanEntry(body, existing);
      if (!clean) return entries;
      const entry: VaultEntry = { ...clean, id: existing?.id ?? newId(), updatedAt: new Date().toISOString() };
      result.entry = entry;
      return existing ? entries.map((e) => (e.id === existing.id ? entry : e)) : [...entries, entry];
    });
    if (!result.entry) return fail(400, 'Please give the entry a name.');
    return json({ ok: true, entry: { ...result.entry, value: '', masked: mask(result.entry.value) } }, 200, NO_STORE);
  } catch (e) {
    return problem(e);
  }
}

export async function DELETE(req: Request) {
  const blocked = gate(req);
  if (blocked) return blocked;
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail(400, 'Bad request.');
  try {
    await updateVault((entries) => entries.filter((e) => e.id !== id));
    return json({ ok: true }, 200, NO_STORE);
  } catch (e) {
    return problem(e);
  }
}
