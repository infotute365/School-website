import { route } from '@/lib/api.js';
import { ActivityLog } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { escapeRegex } from '@/lib/text.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req }) => {
  const sp = req.nextUrl.searchParams;
  const f = {};
  if (sp.get('action')) f.action = sp.get('action');
  if (sp.get('resource')) f.resource = sp.get('resource');
  const q = (sp.get('q') || '').trim().slice(0, 80);
  if (q) f.$or = [{ userName: { $regex: escapeRegex(q), $options: 'i' } }, { summary: { $regex: escapeRegex(q), $options: 'i' } }];
  const size = 40;
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
  const [rows, total] = await Promise.all([ActivityLog.find(f).sort({ at: -1 }).skip((page - 1) * size).limit(size).lean(), ActivityLog.countDocuments(f)]);
  return { items: rows.map((r) => plain(r)), total, page, pages: Math.max(1, Math.ceil(total / size)) };
}, { auth: 'activity' });
