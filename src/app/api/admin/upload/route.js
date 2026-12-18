import { route, HttpError } from '@/lib/api.js';
import { saveUpload } from '@/lib/storage.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// POST multipart/form-data: file (one or many) + kind = image | document | video
export const POST = route(async ({ req, user, ip }) => {
  let form;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, 'Could not read the upload.');
  }
  const kind = String(form.get('kind') || 'image');
  const files = form.getAll('file').filter((f) => typeof f !== 'string');
  if (!files.length) throw new HttpError(400, 'Choose a file to upload.');
  if (files.length > 30) throw new HttpError(400, 'You can upload up to 30 files at a time.');
  const results = [];
  const failures = [];
  for (const f of files) {
    try {
      results.push(await saveUpload(f, kind));
    } catch (e) {
      failures.push({ name: f.name, error: e.message });
    }
  }
  if (!results.length) throw new HttpError(failures[0] ? 415 : 400, failures[0]?.error || 'Upload failed.');
  await logActivity({ user, action: 'upload', resource: 'files', summary: `Uploaded ${results.length} ${kind} file(s)`, ip });
  return { files: results, failures };
}, { auth: 'user', limit: { limit: 120, windowMs: 10 * 60 * 1000, key: 'upload' } });
