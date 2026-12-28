import { route, readJson, HttpError } from '@/lib/api.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { findByTrack, describeTrack } from '@/lib/trackLookup.js';
import { TRACK_KINDS } from '@/lib/track.js';

export const dynamic = 'force-dynamic';
const FIELDS = [{ name: 'message', label: 'Your reply', type: 'textarea', required: true, max: 1500 }];

// The applicant answers a question from the school. Stored as a remark from "Applicant" (shown in the admin history).
export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 10_000);
  if (body.website) return { ok: true };
  if (!(Number(body.elapsed) >= 2000)) throw new HttpError(429, 'Please review your reply and send it again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const { message } = validateOrThrow(FIELDS, body);
  const hit = await findByTrack(body.code);
  if (!hit) throw new HttpError(404, 'We could not find that tracking number.');
  const info = describeTrack(hit);
  if (!info.canReply) throw new HttpError(422, 'This request is closed, so replies are no longer accepted.');
  hit.doc.remarks.push({ text: message, by: 'Applicant', from: 'applicant', public: true, at: new Date() });
  await hit.doc.save();
  const settings = await getSiteSettings();
  sendMail({
    to: adminRecipients(settings), subject: `Applicant reply: ${hit.code} (${TRACK_KINDS[hit.prefix].label})`,
    html: `<p>An applicant replied on <b>${esc(hit.code)}</b> (${esc(info.about)}):</p><p>${esc(message).replace(/\n/g, '<br>')}</p><p>Open the record in the admin inbox to respond.</p>`,
    text: `Applicant reply on ${hit.code} (${info.about}):\n\n${message}`,
  });
  return { ok: true, track: describeTrack(hit) };
}, { limit: { limit: 10, windowMs: 60 * 60 * 1000, key: 'track-reply' } });
