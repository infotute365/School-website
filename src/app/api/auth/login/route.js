import bcrypt from 'bcryptjs';
import { route, readJson, HttpError, json } from '@/lib/api.js';
import { AdminUser } from '@/models/index.js';
import { verifyPassword, signSession, setSessionCookies, loadRoles } from '@/lib/auth.js';
import { logActivity } from '@/lib/audit.js';
import { rateLimit } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

let DUMMY;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 10_000);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const password = String(body.password || '').slice(0, 200);
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.');

  const perEmail = rateLimit(`login-email:${email}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!perEmail.ok) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');

  const user = await AdminUser.findOne({ email }).select('+passwordHash');
  const generic = new HttpError(401, 'Incorrect email or password.');
  if (!user) {
    DUMMY ||= bcrypt.hashSync('dummy-password-for-timing', 12);
    await bcrypt.compare(password, DUMMY); // keep timing similar whether or not the account exists
    throw generic;
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new HttpError(423, 'This account is temporarily locked after too many failed attempts. Try again in 15 minutes.');
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    user.failedAttempts = (user.failedAttempts || 0) + 1;
    if (user.failedAttempts >= MAX_FAILS) { user.lockUntil = new Date(Date.now() + LOCK_MS); user.failedAttempts = 0; }
    await user.save();
    await logActivity({ user: { id: user._id, name: user.name }, action: 'login-failed', resource: 'users', docId: user._id, summary: 'Failed sign-in attempt', ip });
    throw generic;
  }
  if (!user.active) throw new HttpError(403, 'This account has been disabled. Contact the Super Admin.');

  user.failedAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  const roles = await loadRoles();
  const res = json({
    user: { id: String(user._id), name: user.name, email: user.email, role: user.role, roleName: roles[user.role]?.name, permissions: roles[user.role]?.permissions || [], mustChangePassword: !!user.mustChangePassword },
  });
  setSessionCookies(res, signSession(user));
  await logActivity({ user: { id: user._id, name: user.name }, action: 'login', resource: 'users', docId: user._id, summary: 'Signed in', ip });
  return res;
}, { limit: { limit: 30, windowMs: 15 * 60 * 1000, key: 'login' } });
