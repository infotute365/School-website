import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { Revision } from '@/models/index.js';
import { plain, restoreRevision } from '@/lib/content.js';

export const dynamic = 'force-dynamic';

// GET ?resource=&docId=   → versions of one item;  GET (no docId) → latest versions across the site
export const GET = route(async ({ req }) => {
  const sp = req.nextUrl.searchParams;
  const filter = {};
  if (sp.get('resource')) filter.resource = sp.get('resource');
  if (sp.get('docId')) filter.docId = sp.get('docId');
  const rows = await Revision.find(filter).select('-data').sort({ at: -1 }).limit(sp.get('docId') ? 100 : 80).lean();
  return { items: rows.map((r) => plain(r)) };
}, { auth: 'versions' });

export const POST = route(async ({ req, user, ip }) => {
  const { id } = await readJson(req, 1000);
  if (!isOid(id)) throw new HttpError(400, 'Invalid version.');
  return restoreRevision(id, user, ip);
}, { auth: 'versions' });
