import { route, readJson, HttpError } from '@/lib/api.js';
import { AdminUser } from '@/models/index.js';
import { hashPassword, loadRoles, passwordProblem, tempPassword } from '@/lib/auth.js';
import { plain } from '@/lib/content.js';
import { logActivity } from '@/lib/audit.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const [rows, roles] = await Promise.all([AdminUser.find().sort({ createdAt: 1 }).lean(), loadRoles(true)]);
  return { items: rows.map((u) => ({ ...plain(u), roleName: roles[u.role]?.name || u.role })), roles: Object.values(roles).map((r) => ({ key: r.key, name: r.name })) };
}, { auth: 'users' });

export const POST = route(async ({ req, user, ip }) => {
  const b = await readJson(req, 10_000);
  const roles = await loadRoles();
  const email = String(b.email || '').trim().toLowerCase();
  const name = String(b.name || '').trim().slice(0, 120);
  if (!name) throw new HttpError(422, 'Name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError(422, 'Enter a valid email address.');
  if (!roles[b.role]) throw new HttpError(422, 'Choose a role.');
  if (b.role === 'super_admin' && user.role !== 'super_admin') throw new HttpError(403, 'Only a Super Admin can create another Super Admin.');
  let password = String(b.password || '');
  const generated = !password;
  if (generated) password = tempPassword();
  else { const p = passwordProblem(password); if (p) throw new HttpError(422, p); }
  const doc = await AdminUser.create({ name, email, role: b.role, passwordHash: await hashPassword(password), mustChangePassword: true });
  await logActivity({ user, action: 'create', resource: 'users', docId: doc._id, summary: `Created user ${email} (${b.role})`, ip });
  // The temporary password is shown once to the creator and never stored in plain text.
  return { user: plain(doc), temporaryPassword: password };
}, { auth: 'users' });
