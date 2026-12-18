import path from 'node:path';
import { route, readJson, HttpError } from '@/lib/api.js';
import { exportAll, validateBackup, restoreAll, writeBackupFile } from '@/lib/backup.js';
import { invalidateRoleCache } from '@/lib/auth.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Download a full backup (includes password hashes and the encrypted Facebook token — keep the file private).
export const GET = route(async ({ user, ip }) => {
  const data = await exportAll();
  await logActivity({ user, action: 'backup', resource: 'backup', summary: 'Downloaded a full backup', ip });
  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="school-cms-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}, { auth: 'backup' });

// Restore: body { backup, confirm: "RESTORE" }. A safety copy of the current data is written first.
export const POST = route(async ({ req, user, ip }) => {
  const body = await readJson(req, 80_000_000);
  if (body.confirm !== 'RESTORE') throw new HttpError(422, 'Type RESTORE to confirm.');
  const problem = validateBackup(body.backup);
  if (problem) throw new HttpError(422, problem);
  const safety = await writeBackupFile(path.resolve(process.env.BACKUP_DIR || './backups'), 30);
  const counts = await restoreAll(body.backup);
  invalidateRoleCache();
  await logActivity({ user, action: 'restore', resource: 'backup', summary: 'Restored the website from a backup file', ip });
  return { ok: true, counts, safetyBackup: path.basename(safety.file), note: 'You may need to sign in again.' };
}, { auth: 'backup' });
