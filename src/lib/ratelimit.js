// Small in-memory limiter + a self-hosted signed maths CAPTCHA (no third-party scripts).
// For multi-instance deployments swap the Map for Redis; the interface stays the same.
import { hmac, safeEqual } from './crypto.js';

const g = globalThis;
g.__rl ||= new Map();

export function rateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const hits = (g.__rl.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    g.__rl.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  g.__rl.set(key, hits);
  if (g.__rl.size > 5000) for (const [k, v] of g.__rl) if (!v.length || now - v[v.length - 1] > 3600e3) g.__rl.delete(k);
  return { ok: true };
}

export function clientIp(req) {
  const xf = req.headers.get('x-forwarded-for');
  return (xf ? xf.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'unknown';
}

// ---- CAPTCHA -------------------------------------------------------------------------------------
export function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 2 + Math.floor(Math.random() * 8);
  const exp = Date.now() + 15 * 60 * 1000;
  const nonce = Math.random().toString(36).slice(2, 10);
  const payload = `${a + b}.${exp}.${nonce}`;
  return { question: `What is ${a} + ${b}?`, token: `${exp}.${nonce}.${hmac(payload)}` };
}

const used = (g.__captchaUsed ||= new Set());

export function verifyCaptcha(token, answer) {
  const [exp, nonce, sig] = String(token || '').split('.');
  if (!exp || !nonce || !sig || Date.now() > Number(exp) || used.has(nonce)) return false;
  const n = Number(String(answer || '').trim());
  if (!Number.isInteger(n)) return false;
  if (!safeEqual(sig, hmac(`${n}.${exp}.${nonce}`))) return false;
  used.add(nonce);
  if (used.size > 5000) used.clear();
  return true;
}
