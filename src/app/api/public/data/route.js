import { route, json } from '@/lib/api.js';
import { getDynamicData, DYNAMIC_KEYS } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

// Public, read-only. Used by the front-end editor when an administrator adds a data-driven section.
export const GET = route(async ({ req }) => {
  const keys = (req.nextUrl.searchParams.get('types') || '').split(',').filter((k) => DYNAMIC_KEYS.includes(k));
  return json({ data: await getDynamicData(keys) }, 200, { 'Cache-Control': 'no-store' });
}, { limit: { limit: 120, windowMs: 60 * 1000, key: 'data' } });
