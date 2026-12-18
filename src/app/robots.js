import { env } from '@/lib/env.js';
import { connectDB } from '@/lib/db.js';
import { getSeo } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

export default async function robots() {
  let index = true;
  try { await connectDB(); index = (await getSeo()).robotsIndex !== false; } catch { /* default: allow */ }
  return {
    rules: index ? [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }] : [{ userAgent: '*', disallow: '/' }],
    sitemap: `${env.SITE_URL}/sitemap.xml`,
  };
}
