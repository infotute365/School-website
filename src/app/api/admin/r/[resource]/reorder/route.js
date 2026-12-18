import { route, readJson, HttpError } from '@/lib/api.js';
import { RESOURCES } from '@/lib/resources.js';
import { proposeOrApply } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

export const POST = route(async ({ req, params, user, ip }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg) throw new HttpError(404, 'Unknown content type.');
  if (!can(user, cfg.module)) throw new HttpError(403, 'You do not have permission to do this.');
  const { ids } = await readJson(req, 100_000);
  return proposeOrApply({ resource: cfg.key, action: 'reorder', ids, user, ip });
}, { auth: 'user' });
