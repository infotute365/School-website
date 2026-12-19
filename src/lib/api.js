import { NextResponse } from 'next/server';
import { connectDB } from './db.js';
import { getSession } from './auth.js';
import { can } from './permissions.js';
import { ValidationError } from './validate.js';
import { rateLimit, clientIp } from './ratelimit.js';
import { env } from './env.js';

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const json = (data, status = 200, headers) => NextResponse.json(data, { status, headers });

function sameOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser clients and same-origin GET-like navigations
  try {
    // Behind a reverse proxy the Host header can differ from the public name, so also accept the configured SITE_URL
    // (with or without "www.") and X-Forwarded-Host. Any other origin is still refused.
    const strip = (h = '') => String(h).split(',')[0].trim().toLowerCase().replace(/^www\./, '');
    const o = strip(new URL(origin).host);
    const allowed = [req.headers.get('x-forwarded-host'), req.headers.get('host'), new URL(env.SITE_URL).host].map(strip);
    return allowed.includes(o);
  } catch {
    return false;
  }
}

/**
 * Wraps an API handler.
 *  opts.auth   – 'none' (public) | 'user' (any signed-in admin) | permission string (e.g. 'notices')
 *  opts.limit  – { limit, windowMs, key } per-IP rate limit
 * The handler receives { req, params, user, ip } and returns a plain object (→ JSON) or a Response.
 */
export function route(handler, opts = {}) {
  return async (req, ctx = {}) => {
    try {
      const ip = clientIp(req);
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !sameOrigin(req)) {
        throw new HttpError(403, 'Cross-site request blocked.');
      }
      if (opts.limit) {
        // If the proxy does not forward the visitor's IP, everyone would share one bucket – loosen the limit instead of locking visitors out.
        const lim = ip === 'unknown' ? { ...opts.limit, limit: opts.limit.limit * 20 } : opts.limit;
        const r = rateLimit(`${opts.limit.key || req.nextUrl.pathname}:${ip}`, lim);
        if (!r.ok) throw new HttpError(429, `Too many requests. Please try again in ${Math.ceil(r.retryAfter / 60)} minute(s).`);
      }
      if (opts.db !== false) await connectDB();
      let user = null;
      if (opts.auth && opts.auth !== 'none') {
        user = await getSession();
        if (!user) throw new HttpError(401, 'Please sign in.');
        if (opts.auth !== 'user' && !can(user, opts.auth)) throw new HttpError(403, 'You do not have permission to do this.');
      }
      const out = await handler({ req, params: ctx.params || {}, user, ip });
      if (out instanceof Response) return out;
      return json(out ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e) {
  if (e instanceof ValidationError) {
    return json({ error: e.errors.map((x) => x.message).join(' · ') || 'Please check the form.', errors: e.errors }, 422);
  }
  if (e instanceof HttpError) return json({ error: e.message, ...(e.extra || {}) }, e.status);
  if (e?.name === 'ValidationError' && e.errors) {
    return json({ error: Object.values(e.errors).map((x) => x.message).join(' · ') }, 422);
  }
  if (e?.code === 11000) return json({ error: 'That value is already in use (duplicate).' }, 409);
  if (e?.name === 'CastError') return json({ error: 'Invalid identifier.' }, 400);
  if (e?.name === 'MongooseServerSelectionError' || e?.name === 'MongoServerSelectionError') {
    console.error('[db]', e.message);
    return json({ error: 'The database is not reachable right now. Please try again shortly.' }, 503);
  }
  console.error('[api]', e);
  return json({ error: 'Something went wrong on the server.' }, 500);
}

export async function readJson(req, max = 2_000_000) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > max) throw new HttpError(413, 'Request too large.');
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, 'Invalid JSON body.');
  }
}

export function isOid(s) {
  return /^[a-f0-9]{24}$/i.test(String(s || ''));
}
