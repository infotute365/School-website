import { route, HttpError } from '@/lib/api.js';
import { KINDS, buildInboxFilter } from '@/lib/inbox.js';
import { toCsv } from '@/lib/text.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

// CSV opens directly in Excel. Honours the same filters as the on-screen list.
export const GET = route(async ({ req, params, user, ip }) => {
  const k = KINDS[params.kind];
  if (!k) throw new HttpError(404, 'Unknown list.');
  if (!can(user, params.kind)) throw new HttpError(403, 'You do not have permission to do this.');
  const rows = await k.Model.find(buildInboxFilter(params.kind, req.nextUrl.searchParams)).sort({ createdAt: -1 }).limit(20000).lean();
  const csv = toCsv(rows, k.csv);
  await logActivity({ user, action: 'export', resource: params.kind, summary: `Exported ${rows.length} ${params.kind.replace('_', ' ')} to CSV`, ip });
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${params.kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}, { auth: 'user' });
