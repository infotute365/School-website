import { route } from '@/lib/api.js';
import { getSiteSettings } from '@/lib/site.js';
import { parseRoles } from '@/lib/alumniRoles.js';
import { can } from '@/lib/permissions.js';
import { HttpError } from '@/lib/api.js';

export const dynamic = 'force-dynamic';

// Role list for the Alumni form dropdown (needs the alumni permission, not full settings access).
export const GET = route(async ({ user }) => {
  if (!can(user, 'alumni')) throw new HttpError(403, 'You do not have permission for alumni.');
  const s = await getSiteSettings();
  return { roles: parseRoles(s.general.alumniRoles) };
});
