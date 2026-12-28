// Signed unsubscribe link so nobody can remove other people's addresses.
import crypto from 'node:crypto';
import { env } from './env.js';
export const unsubToken = (email) => crypto.createHmac('sha256', env.JWT_SECRET).update(`tender-unsub:${String(email).toLowerCase()}`).digest('hex').slice(0, 32);
export const unsubUrl = (email) => `${env.SITE_URL}/api/public/tender-subscribe?email=${encodeURIComponent(email)}&token=${unsubToken(email)}`;

