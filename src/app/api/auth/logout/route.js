import { route, json } from '@/lib/api.js';
import { clearSessionCookies } from '@/lib/auth.js';

export const dynamic = 'force-dynamic';

export const POST = route(async () => {
  const res = json({ ok: true });
  clearSessionCookies(res);
  return res;
});
