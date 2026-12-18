import { route, readJson, HttpError } from '@/lib/api.js';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { loadSettingsGroup, saveSettingsGroup } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

function check(group, user) {
  const g = SETTINGS_GROUPS[group];
  if (!g) throw new HttpError(404, 'Unknown settings group.');
  if (!can(user, g.module)) throw new HttpError(403, 'You do not have permission to do this.');
}

export const GET = route(async ({ params, user }) => {
  check(params.group, user);
  return { values: await loadSettingsGroup(params.group) };
}, { auth: 'user' });

export const PUT = route(async ({ req, params, user, ip }) => {
  check(params.group, user);
  const body = await readJson(req, 1_000_000);
  return { values: await saveSettingsGroup(params.group, body, user, ip) };
}, { auth: 'user' });
