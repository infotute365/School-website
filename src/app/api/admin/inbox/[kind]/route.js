import { route, HttpError } from '@/lib/api.js';
import { KINDS, buildInboxFilter } from '@/lib/inbox.js';
import { plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, params, user }) => {
  const k = KINDS[params.kind];
  if (!k) throw new HttpError(404, 'Unknown list.');
  if (!can(user, params.kind)) throw new HttpError(403, 'You do not have permission to do this.');
  const sp = req.nextUrl.searchParams;
  const filter = buildInboxFilter(params.kind, sp);
  const size = Math.min(100, Math.max(1, parseInt(sp.get('size') || '20', 10) || 20));
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
  const [rows, total, counts] = await Promise.all([
    k.Model.find(filter).select('-remarks -ip').sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(),
    k.Model.countDocuments(filter),
    k.Model.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  return { items: rows.map((r) => plain(r)), total, page, size, pages: Math.max(1, Math.ceil(total / size)), counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) };
}, { auth: 'user' });
