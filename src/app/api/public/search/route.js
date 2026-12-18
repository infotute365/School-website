import { route, json } from '@/lib/api.js';
import { searchSite } from '@/lib/search.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req }) => {
  const q = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 80);
  return json({ q, results: await searchSite(q) });
}, { limit: { limit: 60, windowMs: 60 * 1000, key: 'search' } });
