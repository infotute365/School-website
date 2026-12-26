import { route, readJson, HttpError } from '@/lib/api.js';
import { Alumnus } from '@/models/index.js';
import { ALUMNI_FIELDS } from '@/lib/forms.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

// Public alumni "join / update" form. The entry is saved HIDDEN (published: false) until an admin approves it.
export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 20_000);
  if (body.website) return { ok: true }; // honeypot
  if (!(Number(body.elapsed) >= 2500)) throw new HttpError(429, 'Please review your details and submit again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const d = validateOrThrow(ALUMNI_FIELDS, body);
  const batch = parseInt(d.batch, 10);
  if (!(batch >= 1950 && batch <= new Date().getFullYear() + 1)) throw new HttpError(422, 'Please choose a valid batch year.');
  const { declaration, ...rest } = d;
  await Alumnus.create({ ...rest, batch, source: 'form', published: false, featured: false, ip });
  const settings = await getSiteSettings();
  sendMail({
    to: adminRecipients(settings), replyTo: d.email, subject: `Alumni details submitted – ${d.name} (Batch ${batch})`,
    html: `<p><b>${esc(d.name)}</b> (Batch ${batch}) sent their alumni details through the website. They stay hidden until you approve them in Admin → Alumni.</p><p>${esc(d.profession || '')} ${esc(d.organisation || '')} ${esc(d.city || '')}</p><p>Email: ${esc(d.email)}${d.phone ? ', phone: ' + esc(d.phone) : ''}</p>${d.message ? `<p>${esc(d.message).replace(/\n/g, '<br>')}</p>` : ''}`,
    text: `${d.name} (Batch ${batch}) – ${d.email}\n${d.message || ''}`,
  });
  return { ok: true };
}, { limit: { limit: 5, windowMs: 60 * 60 * 1000, key: 'alumni' } });
