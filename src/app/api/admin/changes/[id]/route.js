import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { ChangeRequest, MODELS } from '@/models/index.js';
import { RESOURCES } from '@/lib/resources.js';
import { plain, diffFields, reviewChange } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ params, user }) => {
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const cr = await ChangeRequest.findById(params.id).lean();
  if (!cr) throw new HttpError(404, 'Request not found.');
  if (!can(user, 'approve') && String(cr.requestedBy) !== user.id) throw new HttpError(403, 'Not allowed.');
  const out = { request: plain(cr), diff: [], current: null };
  const cfg = RESOURCES[cr.resource];
  if (cfg && (cr.action === 'update' || cr.action === 'delete') && isOid(cr.docId)) {
    const cur = await MODELS[cr.resource].findById(cr.docId).lean();
    out.current = cur ? plain(cur) : null;
    if (cur && cr.action === 'update') out.diff = diffFields(cfg.fields, plain(cur), cr.data || {});
  } else if (cfg && cr.action === 'create') {
    out.diff = (cfg.fields || []).filter((f) => cr.data?.[f.name] !== undefined && cr.data?.[f.name] !== '' && f.type !== 'manage').map((f) => ({ name: f.name, label: f.label, type: f.type, before: '', after: cr.data[f.name] }));
  } else if (cr.action === 'publish-page') {
    const page = await MODELS.pages.findOne({ slug: cr.docId }).lean();
    const live = new Map((page?.sections || []).map((s) => [s.id, JSON.stringify(s)]));
    const proposed = (cr.data?.sections || []).map((s) => ({ id: s.id, type: s.type, title: s.content?.title || '', visible: s.visible, change: !live.has(s.id) ? 'added' : live.get(s.id) !== JSON.stringify(s) ? 'changed' : 'same' }));
    const removed = (page?.sections || []).filter((s) => !(cr.data?.sections || []).some((p) => p.id === s.id)).map((s) => ({ id: s.id, type: s.type, title: s.content?.title || '', change: 'removed' }));
    out.sections = [...proposed, ...removed];
    out.pageTitle = { before: page?.title, after: cr.data?.title };
  }
  return out;
}, { auth: 'user' });

// body: { decision: 'approve' | 'reject', note }
export const POST = route(async ({ req, params, user, ip }) => {
  const { decision, note } = await readJson(req, 5000);
  if (!['approve', 'reject'].includes(decision)) throw new HttpError(400, 'Decision must be approve or reject.');
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  return { request: await reviewChange({ requestId: params.id, decision, note, user, ip }) };
}, { auth: 'approve' });
