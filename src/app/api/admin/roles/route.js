import { route, readJson, HttpError } from '@/lib/api.js';
import { Role } from '@/models/index.js';
import { loadRoles, invalidateRoleCache } from '@/lib/auth.js';
import { MODULES, FLAGS, DEFAULT_ROLES } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const roles = await loadRoles(true);
  return { roles: Object.values(roles), modules: MODULES, flags: FLAGS };
}, { auth: 'users' });

// body: { key, permissions: [...] } — the Super Admin role is fixed and cannot be edited
export const PUT = route(async ({ req, user, ip }) => {
  if (user.role !== 'super_admin') throw new HttpError(403, 'Only a Super Admin can change role permissions.');
  const { key, permissions } = await readJson(req, 10_000);
  if (!DEFAULT_ROLES[key] || key === 'super_admin') throw new HttpError(422, 'That role cannot be edited.');
  const valid = new Set([...MODULES, ...FLAGS].map((x) => x.key));
  const clean = [...new Set((Array.isArray(permissions) ? permissions : []).filter((p) => valid.has(p)))];
  const def = DEFAULT_ROLES[key];
  await Role.updateOne({ key }, { $set: { name: def.name, description: def.description, permissions: clean, system: true } }, { upsert: true });
  invalidateRoleCache();
  await logActivity({ user, action: 'update', resource: 'users', docId: key, summary: `Changed permissions of role “${def.name}”`, ip });
  return { ok: true };
}, { auth: 'users' });
