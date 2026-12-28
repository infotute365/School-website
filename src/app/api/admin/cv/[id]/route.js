import fs from 'node:fs/promises';
import path from 'node:path';
import { route, HttpError, isOid } from '@/lib/api.js';
import { JobApplication } from '@/models/index.js';
import { can } from '@/lib/permissions.js';
import { uploadRoot, MIME } from '@/lib/storage.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Applicant CVs are private: only staff with the "Job applications" permission can download them.
export const GET = route(async ({ params, user, ip }) => {
  if (!can(user, 'job_applications')) throw new HttpError(403, 'You do not have permission to do this.');
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const a = await JobApplication.findById(params.id).lean();
  if (!a?.cvFile) throw new HttpError(404, 'CV not found.');
  const rel = a.cvFile.replace(/^\/api\/files\//, '');
  const full = path.resolve(uploadRoot(), rel);
  const ext = path.extname(full).toLowerCase();
  if (!full.startsWith(uploadRoot() + path.sep) || !MIME[ext]) throw new HttpError(404, 'CV not found.');
  let buf;
  try { buf = await fs.readFile(full); } catch { throw new HttpError(404, 'The CV file is missing from the server.'); }
  const nm = String(a.name || 'applicant').replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'applicant';
  await logActivity({ user, action: 'view', resource: 'job_applications', docId: params.id, summary: `Downloaded CV of ${a.name}`, ip });
  return new Response(buf, { headers: { 'Content-Type': MIME[ext], 'Content-Disposition': `attachment; filename="CV ${nm}${ext}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}, { auth: 'user' });
