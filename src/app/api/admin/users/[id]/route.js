import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { AdminUser } from '@/models/index.js';
import { hashPassword, loadRoles, tempPassword } from '@/lib/auth.js';
import { plain } from '@/lib/content.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

async function lastSuperAdminGuard(target, willLose) {
  if (target.role !== 'super_admin' || !target.active) return;
  if (!willLose) return;
  const others = await AdminUser.countDocuments({ _id: { $ne: target._id }, role: 'super_admin', active: true });
  if (others === 0) throw new HttpError(409, 'There must always be at least one active Super Admin.');
}

export const PUT = route(async ({ req, params, user, ip }) => {
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const b = await readJson(req, 10_000);
  const roles = await loadRoles();
  const doc = await AdminUser.findById(params.id);
  if (!doc) throw new HttpError(404, 'User not found.');
  if ((doc.role === 'super_admin' || b.role === 'super_admin') && user.role !== 'super_admin') throw new HttpError(403, 'Only a Super Admin can change Super Admin accounts.');
  if (b.name !== undefined) doc.name = String(b.name).trim().slice(0, 120) || doc.name;
  if (b.role !== undefined) {
    if (!roles[b.role]) throw new HttpError(422, 'Unknown role.');
    await lastSuperAdminGuard(doc, b.role !== 'super_admin');
    doc.role = b.role;
  }
  if (b.active !== undefined) {
    if (String(doc._id) === user.id && !b.active) throw new HttpError(409, 'You cannot disable your own account.');
    await lastSuperAdminGuard(doc, !b.active);
    doc.active = !!b.active;
  }
  let temporaryPassword;
  if (b.resetPassword) {
    temporaryPassword = tempPassword();
    doc.passwordHash = await hashPassword(temporaryPassword);
    doc.mustChangePassword = true;
    doc.failedAttempts = 0;
    doc.lockUntil = undefined;
  }
  if (b.unlock) { doc.failedAttempts = 0; doc.lockUntil = undefined; }
  // role / state / password changes sign the user out everywhere
  doc.tokenVersion = (doc.tokenVersion || 0) + 1;
  await doc.save();
  await logActivity({ user, action: 'update', resource: 'users', docId: doc._id, summary: `Updated user ${doc.email}${b.resetPassword ? ' (password reset)' : ''}`, ip });
  return { user: plain(doc), temporaryPassword };
}, { auth: 'users' });

export const DELETE = route(async ({ params, user, ip }) => {
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const doc = await AdminUser.findById(params.id);
  if (!doc) throw new HttpError(404, 'User not found.');
  if (String(doc._id) === user.id) throw new HttpError(409, 'You cannot delete your own account.');
  if (doc.role === 'super_admin' && user.role !== 'super_admin') throw new HttpError(403, 'Only a Super Admin can delete a Super Admin.');
  await lastSuperAdminGuard(doc, true);
  await doc.deleteOne();
  await logActivity({ user, action: 'delete', resource: 'users', docId: params.id, summary: `Deleted user ${doc.email}`, ip });
  return { deleted: true };
}, { auth: 'users' });
