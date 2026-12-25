import path from 'node:path';
import { route, readJson, HttpError } from '@/lib/api.js';
import { CLEAN_MODULES, cleanupCounts, cleanupDelete } from '@/lib/cleanup.js';
import { writeBackupFile } from '@/lib/backup.js';
import { logActivity } from '@/lib/audit.js';
import { can } from '@/lib/permissions.js';
import { getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const day = (s, end) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return null;
  const d = new Date(s + (end ? 'T23:59:59.999Z' : 'T00:00:00.000Z'));
  return isNaN(d) ? null : d;
};

// body: { modules: [...], from: 'YYYY-MM-DD', to: 'YYYY-MM-DD', mode: 'preview' | 'delete', confirm: 'DELETE' }
export const POST = route(async ({ req, user, ip }) => {
  const b = await readJson(req, 10_000);
  const allowed = CLEAN_MODULES.map((m) => m.key);
  const keys = [...new Set((Array.isArray(b.modules) ? b.modules : []).filter((k) => allowed.includes(k)))];
  if (!keys.length) throw new HttpError(422, 'Choose at least one module.');
  for (const k of keys) if (!can(user, k === 'calendar' ? 'calendar' : k)) throw new HttpError(403, `You do not have permission for ${k}.`);
  const from = day(b.from, false), to = day(b.to, true);
  if (!from || !to) throw new HttpError(422, 'Choose a valid From and To date.');
  if (to < from) throw new HttpError(422, 'The To date is before the From date.');
  const startMonth = parseInt((await getSiteSettings()).general.sessionStartMonth || '4', 10) || 4;
  if (b.mode !== 'delete') return { counts: await cleanupCounts(keys, from, to, startMonth) };
  if (b.confirm !== 'DELETE') throw new HttpError(422, 'Type DELETE to confirm.');
  const safety = await writeBackupFile(path.resolve(process.env.BACKUP_DIR || './backups'), 30);
  const deleted = await cleanupDelete(keys, from, to, startMonth);
  await logActivity({ user, action: 'delete', resource: 'cleanup', summary: `Data clean-up ${b.from} to ${b.to}: ${Object.entries(deleted).map(([k, v]) => `${v} ${k}`).join(', ')}`, ip });
  return { ok: true, deleted, safetyBackup: path.basename(safety.file) };
}, { auth: 'cleanup' });
