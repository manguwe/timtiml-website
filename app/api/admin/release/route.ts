import { revalidatePath } from 'next/cache';
import { deleteFiles, updateDoc } from '@/lib/portfolio';
import { adminWrite, fail, json } from '@/lib/server/admin-auth';

export const runtime = 'nodejs';

/** Remove a published build (and its file). */
export async function DELETE(req: Request) {
  const denied = adminWrite(req);
  if (denied) return denied;
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail(400, 'Bad request.');
  const removed: string[] = [];
  try {
    await updateDoc((doc) => ({ ...doc, releases: doc.releases.filter((r) => (r.id === id ? (removed.push(r.url), false) : true)) }));
    await deleteFiles(removed);
    revalidatePath('/', 'layout');
    return json({ ok: true });
  } catch {
    return fail(503, 'Could not delete that build.');
  }
}
