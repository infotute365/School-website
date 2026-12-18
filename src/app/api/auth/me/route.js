import { route, json } from '@/lib/api.js';
import { getSession, clearSessionCookies } from '@/lib/auth.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const user = await getSession();
  if (!user) {
    const res = json({ user: null });
    clearSessionCookies(res); // drop a stale "is admin" flag
    return res;
  }
  return { user };
});
