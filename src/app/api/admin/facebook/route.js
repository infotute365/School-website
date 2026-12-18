import { route } from '@/lib/api.js';
import { getFacebookFeed } from '@/lib/facebook.js';

export const dynamic = 'force-dynamic';

// "Test connection": forces a fresh call to the Graph API and reports the outcome.
export const POST = route(async () => {
  const r = await getFacebookFeed({ force: true });
  return { status: r.status, message: r.message || '', count: r.posts?.length || 0, sample: (r.posts || []).slice(0, 2).map((p) => ({ date: p.date, text: p.text.slice(0, 80) })) };
}, { auth: 'settings' });
