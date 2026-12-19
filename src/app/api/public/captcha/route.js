import { route } from '@/lib/api.js';
import { makeCaptcha } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => makeCaptcha(), { db: false, limit: { limit: 60, windowMs: 10 * 60 * 1000, key: 'captcha' } });
