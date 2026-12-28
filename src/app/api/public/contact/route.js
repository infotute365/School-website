import { newTrackCode } from '@/lib/track.js';
import { env } from '@/lib/env.js';
import { route, readJson, HttpError } from '@/lib/api.js';
import { ContactEnquiry } from '@/models/index.js';
import { CONTACT_FIELDS } from '@/lib/forms.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 20_000);
  if (body.website) return { ok: true };
  if (!(Number(body.elapsed) >= 2500)) throw new HttpError(429, 'Please review your message and send it again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const data = validateOrThrow(CONTACT_FIELDS, body);
  const track = newTrackCode('MSG');
  await ContactEnquiry.create({ ...data, track, ip });
  const settings = await getSiteSettings();
  sendMail({
    to: adminRecipients(settings), replyTo: data.email, subject: `Website contact: ${data.subject || 'New message'} – ${data.name}`,
    html: `<p><b>${esc(data.name)}</b> (${esc(data.email)}${data.phone ? ', ' + esc(data.phone) : ''}) wrote:</p><p>${esc(data.message).replace(/\n/g, '<br>')}</p>`,
    text: `${data.name} <${data.email}> ${data.phone || ''}\n\n${data.message}`,
  });
  const school = settings.general.schoolName || 'School';
  sendMail({
    to: data.email, subject: `We received your message (${track}) – ${school}`,
    html: `<p>Dear ${esc(data.name)},</p><p>Thank you for contacting ${esc(school)}. We will reply as soon as possible.</p><p>Your tracking number is <b>${esc(track)}</b>. Check the status any time at <a href="${env.SITE_URL}/track?ref=${track}">${env.SITE_URL}/track</a>.</p>`,
    text: `Dear ${data.name},\n\nThank you for contacting ${school}. Your tracking number is ${track}. Status: ${env.SITE_URL}/track?ref=${track}`,
  });
  return { ok: true, track };
}, { limit: { limit: 6, windowMs: 60 * 60 * 1000, key: 'contact' } });
