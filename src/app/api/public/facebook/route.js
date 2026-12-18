import { route, json } from '@/lib/api.js';
import { getFacebookFeed } from '@/lib/facebook.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const r = await getFacebookFeed();
  // Only what the browser needs — no token, no internal error text beyond a friendly status.
  return json({ enabled: r.enabled, status: r.status, pageUrl: r.pageUrl || '', posts: r.posts || [] }, 200, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });
}, { limit: { limit: 60, windowMs: 60 * 1000, key: 'fb' } });
