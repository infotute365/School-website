import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { env } from './env.js';
import { connectDB } from './db.js';
import { AdminUser, Role } from '@/models/index.js';
import { DEFAULT_ROLES } from './permissions.js';

export const SESSION_COOKIE = 'sid';
export const FLAG_COOKIE = 'cms_admin'; // readable by JS; contains no secret, only tells the UI to ask /api/auth/me
const MAX_AGE = 8 * 60 * 60; // 8 hours

export const tempPassword = () => crypto.randomBytes(9).toString('base64url') + '7a';
export const hashPassword = (p) => bcrypt.hash(p, 12);
export const verifyPassword = (p, hash) => bcrypt.compare(p, hash);

export function passwordProblem(p = '') {
  if (p.length < 10) return 'Password must be at least 10 characters long.';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password must contain at least one letter and one number.';
  return null;
}

export function signSession(user) {
  return jwt.sign({ uid: String(user._id), v: user.tokenVersion || 0 }, env.JWT_SECRET, { expiresIn: MAX_AGE, algorithm: 'HS256' });
}

export function cookieOptions(httpOnly = true) {
  return { httpOnly, sameSite: 'lax', secure: env.isProd && !env.INSECURE_COOKIES, path: '/', maxAge: MAX_AGE };
}

export function setSessionCookies(res, token) {
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(true));
  res.cookies.set(FLAG_COOKIE, '1', cookieOptions(false));
}

export function clearSessionCookies(res) {
  res.cookies.set(SESSION_COOKIE, '', { ...cookieOptions(true), maxAge: 0 });
  res.cookies.set(FLAG_COOKIE, '', { ...cookieOptions(false), maxAge: 0 });
}

// ---- permissions ---------------------------------------------------------------------------------
const g = globalThis;
g.__roleCache ||= { at: 0, map: null };

export async function loadRoles(force = false) {
  const c = g.__roleCache;
  if (!force && c.map && Date.now() - c.at < 20000) return c.map;
  await connectDB();
  const docs = await Role.find().lean();
  const map = {};
  for (const [k, v] of Object.entries(DEFAULT_ROLES)) map[k] = { key: k, ...v };
  for (const d of docs) map[d.key] = { key: d.key, name: d.name, description: d.description, permissions: d.permissions || [] };
  // The Super Admin can never be locked out by editing the role matrix.
  map.super_admin = { ...map.super_admin, permissions: DEFAULT_ROLES.super_admin.permissions };
  c.map = map;
  c.at = Date.now();
  return map;
}

export function invalidateRoleCache() {
  g.__roleCache = { at: 0, map: null };
}

// ---- session -------------------------------------------------------------------------------------
export async function getSession() {
  let token;
  try {
    token = cookies().get(SESSION_COOKIE)?.value;
  } catch {
    return null;
  }
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  try {
    await connectDB();
    const u = await AdminUser.findById(payload.uid).lean();
    if (!u || !u.active || (u.tokenVersion || 0) !== payload.v) return null;
    const roles = await loadRoles();
    const role = roles[u.role];
    return {
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      roleName: role?.name || u.role,
      permissions: role?.permissions || [],
      mustChangePassword: !!u.mustChangePassword,
    };
  } catch {
    return null;
  }
}
