import { route, readJson, HttpError } from '@/lib/api.js';
import { RESOURCES } from '@/lib/resources.js';
import { MODELS, JobApplication } from '@/models/index.js';
import { proposeOrApply, plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { escapeRegex } from '@/lib/text.js';
import { noticeStatus } from '@/lib/site.js';

import { tenderState } from '@/lib/tenders.js';
import { vacancyState } from '@/lib/careers.js';
export const dynamic = 'force-dynamic';

function cfgFor(params, user) {
  const cfg = RESOURCES[params.resource];
  if (!cfg) throw new HttpError(404, 'Unknown content type.');
  if (!can(user, cfg.module)) throw new HttpError(403, 'You do not have permission to do this.');
  return cfg;
}

export const GET = route(async ({ req, params, user }) => {
  const cfg = cfgFor(params, user);
  const Model = MODELS[cfg.key];
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().slice(0, 100);
  const filter = {};
  if (q && cfg.search?.length) filter.$or = cfg.search.map((f) => ({ [f]: { $regex: escapeRegex(q), $options: 'i' } }));
  for (const f of cfg.filters || []) {
    const v = sp.get(f.name);
    if (v) filter[f.name] = v;
  }
  if (sp.get('published') === 'true') filter.published = true;
  if (sp.get('published') === 'false') filter.published = false;

  const all = sp.get('all') === '1';
  const size = all ? 500 : Math.min(100, Math.max(1, parseInt(sp.get('size') || '20', 10) || 20));
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
  const [rows, total] = await Promise.all([
    Model.find(filter).sort(cfg.sort || { createdAt: -1 }).skip((page - 1) * size).limit(size).lean(),
    Model.countDocuments(filter),
  ]);
  let items = rows.map((r) => plain(r));
  if (cfg.key === 'notices') items = items.map((n) => ({ ...n, status: noticeStatus(n) }));
  if (cfg.key === 'tenders') items = items.map((t) => ({ ...t, state: tenderState(t) }));
  if (cfg.key === 'vacancies') {
    const apps = await JobApplication.find({ vacancy: { $in: items.map((v) => v.id) } }).select('vacancy status').lean();
    const by = {};
    for (const a of apps) { const o = (by[String(a.vacancy)] ||= { n: 0, fresh: 0 }); o.n++; if (a.status === 'new') o.fresh++; }
    items = items.map((v) => ({ ...v, state: vacancyState(v), apps: by[v.id]?.n || 0, newApps: by[v.id]?.fresh || 0 }));
  }
  const extra = {};
  for (const f of cfg.filters || []) {
    if (f.dynamic) extra[f.name] = (await Model.distinct(f.name)).filter(Boolean).sort().reverse();
  }
  return { items, total, page, size, pages: Math.max(1, Math.ceil(total / size)), extra };
}, { auth: 'user' });

export const POST = route(async ({ req, params, user, ip }) => {
  const cfg = cfgFor(params, user);
  const data = await readJson(req);
  return proposeOrApply({ resource: cfg.key, action: 'create', data, user, ip });
}, { auth: 'user' });
