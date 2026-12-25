import { route, HttpError } from '@/lib/api.js';
import { can } from '@/lib/permissions.js';
import { CalendarEvent } from '@/models/index.js';
import { parseWorkbook, checkRows, templateBuffer } from '@/lib/calendarImport.js';
import { proposeOrApply } from '@/lib/content.js';
import { getSessionRange } from '@/lib/site.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET → the Excel template to fill in.
export const GET = route(async () => {
  const buf = await templateBuffer();
  return new Response(buf, { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="academic-calendar-template.xlsx"', 'Cache-Control': 'no-store' } });
}, { auth: 'calendar' });

// POST multipart: file, mode = preview | import, replace = "1" (replace this session's entries first, with confirm = "REPLACE")
export const POST = route(async ({ req, user, ip }) => {
  let form;
  try { form = await req.formData(); } catch { throw new HttpError(400, 'Could not read the upload.'); }
  const file = form.get('file');
  if (!file || typeof file === 'string') throw new HttpError(400, 'Choose an Excel (.xlsx) file.');
  if (file.size > 3_000_000) throw new HttpError(413, 'The file is too large (max 3 MB).');
  if (!/\.xlsx$/i.test(file.name || '')) throw new HttpError(415, 'Please upload an .xlsx file (Excel 2007 or later). Save older .xls files as .xlsx first.');
  let raw;
  try { raw = await parseWorkbook(Buffer.from(await file.arrayBuffer())); } catch { throw new HttpError(422, 'That file could not be read as an Excel workbook.'); }
  if (!raw.length) throw new HttpError(422, 'No rows found. Use the template: Date, End date, Title, Type, Description.');
  const mode = String(form.get('mode') || 'preview');
  const replace = form.get('replace') === '1';
  // "replace" removes this session's entries first, so they must not count as duplicates
  let range = null;
  if (replace) {
    const r = await getSessionRange();
    const probe = await checkRows(raw);
    const dates = probe.filter((x) => x.start).map((x) => x.start).sort();
    range = r ? { from: r.start, to: r.end } : dates.length ? { from: new Date(dates[0] + 'T00:00:00Z'), to: new Date(dates[dates.length - 1] + 'T23:59:59Z') } : null;
  }
  let rows = await checkRows(raw, range);
  const counts = { ok: rows.filter((r) => r.status === 'ok').length, error: rows.filter((r) => r.status === 'error').length, duplicate: rows.filter((r) => r.status === 'duplicate').length };
  if (mode !== 'import') return { rows, counts, truncated: raw.length > 600 };

  if (!can(user, 'publish')) throw new HttpError(403, 'Importing needs the “Publish directly” permission, because it adds many entries at once. Ask an Administrator to import the file.');
  if (replace && form.get('confirm') !== 'REPLACE') throw new HttpError(422, 'Type REPLACE to confirm.');
  let removed = 0;
  if (replace && range) removed = (await CalendarEvent.deleteMany({ startDate: { $gte: range.from, $lte: range.to } })).deletedCount;
  let added = 0;
  for (const r of rows.filter((x) => x.status === 'ok')) {
    await proposeOrApply({ resource: 'calendar', action: 'create', data: { title: r.title, type: r.type, startDate: r.start, endDate: r.end || '', description: r.description, published: true }, user, ip });
    added++;
  }
  await logActivity({ user, action: 'create', resource: 'calendar', summary: `Imported ${added} academic calendar entries from Excel${removed ? ` (replaced ${removed})` : ''}`, ip });
  return { added, removed, skipped: rows.length - added };
}, { auth: 'calendar' });
