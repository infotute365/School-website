import { route, readJson, HttpError } from '@/lib/api.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { findByTrack, describeTrack } from '@/lib/trackLookup.js';

export const dynamic = 'force-dynamic';
const FIELDS = [{ name: 'code', label: 'Tracking number', type: 'text', required: true, max: 30 }];

export const POST = route(async ({ req }) => {
  const body = await readJson(req, 3_000);
  if (body.website) throw new HttpError(404, 'We could not find that tracking number.');
  if (!(Number(body.elapsed) >= 1200)) throw new HttpError(429, 'Please try again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const { code } = validateOrThrow(FIELDS, body);
  const hit = await findByTrack(code);
  // One message for "wrong format" and "no such number": nothing reveals which numbers exist.
  if (!hit) throw new HttpError(404, 'We could not find that tracking number. Please check it and try again.');
  return { track: describeTrack(hit) };
}, { limit: { limit: 30, windowMs: 60 * 60 * 1000, key: 'track' } });
