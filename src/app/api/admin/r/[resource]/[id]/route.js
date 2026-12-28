import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { RESOURCES } from '@/lib/resources.js';
import { MODELS } from '@/models/index.js';
import { proposeOrApply, plain } from '@/lib/content.js';
import { checkTenderResult } from '@/lib/tenders.js';
import { ValidationError } from '@/lib/validate.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

function cfgFor(params, user) {
  const cfg = RESOURCES[params.resource];
  if (!cfg) throw new HttpError(404, 'Unknown content type.');
  if (!can(user, cfg.module)) throw new HttpError(403, 'You do not have permission to do this.');
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  return cfg;
}

export const GET = route(async ({ params, user }) => {
  const cfg = cfgFor(params, user);
  const doc = await MODELS[cfg.key].findById(params.id).lean();
  if (!doc) throw new HttpError(404, `${cfg.label} not found.`);
  return { doc: plain(doc) };
}, { auth: 'user' });

export const PUT = route(async ({ req, params, user, ip }) => {
  const cfg = cfgFor(params, user);
  const data = await readJson(req);
  if (cfg.key === 'tenders' && data && 'outcome' in data) {
    const errs = checkTenderResult(data);
    if (errs.length) throw new ValidationError(errs);
  }
  return proposeOrApply({ resource: cfg.key, action: 'update', id: params.id, data, user, ip });
}, { auth: 'user' });

export const DELETE = route(async ({ params, user, ip }) => {
  const cfg = cfgFor(params, user);
  return proposeOrApply({ resource: cfg.key, action: 'delete', id: params.id, user, ip });
}, { auth: 'user' });
