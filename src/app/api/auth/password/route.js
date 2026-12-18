import { route, readJson, HttpError, json } from '@/lib/api.js';
import { AdminUser } from '@/models/index.js';
import { hashPassword, verifyPassword, passwordProblem, signSession, setSessionCookies } from '@/lib/auth.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

export const POST = route(async ({ req, user, ip }) => {
  const { current, next } = await readJson(req, 10_000);
  const problem = passwordProblem(String(next || ''));
  if (problem) throw new HttpError(422, problem);
  const doc = await AdminUser.findById(user.id).select('+passwordHash');
  if (!(await verifyPassword(String(current || ''), doc.passwordHash))) throw new HttpError(403, 'Your current password is incorrect.');
  if (current === next) throw new HttpError(422, 'Choose a new password that is different from the current one.');
  doc.passwordHash = await hashPassword(next);
  doc.mustChangePassword = false;
  doc.tokenVersion = (doc.tokenVersion || 0) + 1; // signs out every other session
  await doc.save();
  await logActivity({ user, action: 'password', resource: 'users', docId: user.id, summary: 'Changed own password', ip });
  const res = json({ ok: true });
  setSessionCookies(res, signSession(doc));
  return res;
}, { auth: 'user', limit: { limit: 10, windowMs: 15 * 60 * 1000, key: 'pw' } });
