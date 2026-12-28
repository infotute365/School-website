import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { TenderQuery, Tender } from '@/models/index.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

// One click: publish the school's reply to a bidder's query as a public corrigendum on the tender page.
// body: { text }
export const POST = route(async ({ req, params, user, ip }) => {
  if (params.kind !== 'tender_queries' || !isOid(params.id)) throw new HttpError(404, 'Not found.');
  if (!can(user, 'tender_queries') || !can(user, 'tenders')) throw new HttpError(403, 'You need the Tenders and Tender queries permissions to do this.');
  const { text } = await readJson(req, 5_000);
  const t = String(text || '').trim().slice(0, 1500);
  if (!t) throw new HttpError(422, 'Write the reply text first.');
  const q = await TenderQuery.findById(params.id);
  if (!q?.tender) throw new HttpError(404, 'Query not found.');
  const tender = await Tender.findById(q.tender);
  if (!tender) throw new HttpError(404, 'The tender no longer exists.');
  tender.corrigenda.push({ date: new Date(), text: t });
  await tender.save();
  q.remarks.push({ text: 'Reply published as a corrigendum on the tender page.', by: user.name, at: new Date() });
  await q.save();
  await logActivity({ user, action: 'update', resource: 'tenders', docId: String(tender._id), summary: `Published corrigendum from query ${q.track || ''} on ${tender.tenderNo || tender.title}`, ip });
  return { ok: true };
}, { auth: 'user' });
