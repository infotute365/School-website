import { route, readJson, HttpError } from '@/lib/api.js';
import { VacancySubscriber } from '@/models/index.js';
import { VACANCY_SUBSCRIBE_FIELDS } from '@/lib/forms.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { unsubToken } from '@/lib/tenderMail.js';
import { env } from '@/lib/env.js';

export const dynamic = 'force-dynamic';

export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 5_000);
  if (body.website) return { ok: true };
  if (!(Number(body.elapsed) >= 2000)) throw new HttpError(429, 'Please try again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const d = validateOrThrow(VACANCY_SUBSCRIBE_FIELDS, body);
  await VacancySubscriber.updateOne({ email: d.email.toLowerCase() }, { $setOnInsert: { email: d.email.toLowerCase(), name: d.name, ip } }, { upsert: true });
  return { ok: true };
}, { limit: { limit: 5, windowMs: 60 * 60 * 1000, key: 'vac-sub' } });

// Unsubscribe link from the emails: /api/public/vacancy-subscribe?email=…&token=…
export const GET = route(async ({ req }) => {
  const sp = req.nextUrl.searchParams;
  const email = String(sp.get('email') || '').toLowerCase();
  if (!email || sp.get('token') !== unsubToken(`vacancy:${email}`)) throw new HttpError(400, 'This unsubscribe link is not valid.');
  await VacancySubscriber.deleteOne({ email });
  return new Response(null, { status: 302, headers: { Location: `${env.SITE_URL}/careers?unsubscribed=1` } });
});
