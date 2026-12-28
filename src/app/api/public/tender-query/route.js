import { newTrackCode } from '@/lib/track.js';
import { env } from '@/lib/env.js';
import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { Tender, TenderQuery } from '@/models/index.js';
import { TENDER_QUERY_FIELDS } from '@/lib/forms.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { tenderState } from '@/lib/tenders.js';

export const dynamic = 'force-dynamic';

// Pre-bid query / expression of interest. Only for tenders that are published and still open.
export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 20_000);
  if (body.website) return { ok: true };
  if (!(Number(body.elapsed) >= 2500)) throw new HttpError(429, 'Please review your message and send it again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const d = validateOrThrow(TENDER_QUERY_FIELDS, body);
  if (!isOid(body.tender)) throw new HttpError(400, 'Unknown tender.');
  const t = await Tender.findOne({ _id: body.tender, published: true }).lean();
  if (!t) throw new HttpError(404, 'Tender not found.');
  if (tenderState(t) !== 'open') throw new HttpError(422, 'This tender is no longer open for queries.');
  if (t.queryDate && new Date(t.queryDate) < new Date() && d.type === 'query') throw new HttpError(422, 'The last date for pre-bid queries has passed. You can still express interest.');
  const label = d.type === 'eoi' ? 'Expression of interest' : 'Pre-bid query';
  const track = newTrackCode('TQ');
  await TenderQuery.create({ ...d, track, tender: t._id, tenderNo: t.tenderNo, tenderTitle: t.title, subject: `${t.tenderNo || t.title} · ${label} · ${d.firm}`, ip });
  const settings = await getSiteSettings();
  sendMail({
    to: adminRecipients(settings), replyTo: d.email, subject: `${label}: ${t.tenderNo || t.title} – ${d.firm}`,
    html: `<p><b>${esc(label)}</b> for <b>${esc(t.tenderNo || '')} ${esc(t.title)}</b></p><p>${esc(d.firm)}, ${esc(d.name)} (${esc(d.email)}, ${esc(d.phone)})</p><p>${esc(d.message).replace(/\n/g, '<br>')}</p>`,
    text: `${label} for ${t.tenderNo || ''} ${t.title}\n${d.firm}, ${d.name} <${d.email}> ${d.phone}\n\n${d.message}`,
  });
  sendMail({
    to: d.email, subject: `We received your ${label.toLowerCase()} (${track})`,
    html: `<p>Dear ${esc(d.name)},</p><p>We have received your ${esc(label.toLowerCase())} for <b>${esc(t.tenderNo || '')} ${esc(t.title)}</b>.</p><p>Your tracking number is <b>${esc(track)}</b>. Check the status and our reply at <a href="${env.SITE_URL}/track?ref=${track}">${env.SITE_URL}/track</a>.</p>`,
    text: `We received your ${label.toLowerCase()} for ${t.tenderNo || ''} ${t.title}. Tracking number: ${track}. ${env.SITE_URL}/track?ref=${track}`,
  });
  return { ok: true, track };
}, { limit: { limit: 8, windowMs: 60 * 60 * 1000, key: 'tender-query' } });
