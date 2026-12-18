import { route, HttpError, isOid } from '@/lib/api.js';
import { Revision } from '@/models/index.js';
import { plain } from '@/lib/content.js';

export const dynamic = 'force-dynamic';

// Full snapshot of one version (used to preview / compare before restoring)
export const GET = route(async ({ params }) => {
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const r = await Revision.findById(params.id).lean();
  if (!r) throw new HttpError(404, 'Version not found.');
  return { revision: plain(r) };
}, { auth: 'versions' });
