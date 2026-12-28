import { newTrackCode } from '@/lib/track.js';
import { route, readJson, HttpError } from '@/lib/api.js';
import { AdmissionEnquiry, nextSeq } from '@/models/index.js';
import { ADMISSION_FIELDS } from '@/lib/forms.js';
import { validateOrThrow } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { env } from '@/lib/env.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

export const POST = route(async ({ req, ip }) => {
  const body = await readJson(req, 50_000);
  // Spam checks: honeypot field, minimum fill time, CAPTCHA
  if (body.website) return { ok: true, ref: 'ADM-OK' }; // bots get a fake success and nothing is stored
  // `elapsed` is measured in the visitor's browser (so a wrong device clock cannot trigger it)
  if (!(Number(body.elapsed) >= 3000)) throw new HttpError(429, 'That was very quick! Please review the form and submit again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');

  const data = validateOrThrow(ADMISSION_FIELDS, body);
  const age = (Date.now() - new Date(data.dob).getTime()) / (365.25 * 86400000);
  if (age < 1.5 || age > 25) throw new HttpError(422, 'Please check the date of birth.');

  const parent = data.guardianName || data.fatherName || data.motherName;
  const year = new Date().getFullYear();
  const seq = await nextSeq(`admission-${year}`);
  const ref = `ADM-${year}-${String(seq).padStart(5, '0')}`;
  const track = newTrackCode('ADM');
  await AdmissionEnquiry.create({ ...data, ref, track, ip });
  await logActivity({ user: null, action: 'enquiry', resource: 'enquiries', docId: ref, summary: `New admission enquiry ${ref} for ${data.studentName} (${data.applyingClass})`, ip });

  // Notifications are best-effort and never block the confirmation.
  const settings = await getSiteSettings();
  const school = settings.general.schoolName;
  const rows = [['Reference', ref], ['Student', data.studentName], ['Class', data.applyingClass], ['Father', data.fatherName], ['Mother', data.motherName], ['Guardian', data.guardianName || '—'], ['Phone', data.phone], ['Email', data.email]];
  const table = `<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;
  sendMail({ to: adminRecipients(settings), subject: `New admission enquiry ${ref} – ${data.studentName}`, html: `<p>A new admission enquiry was submitted on the website.</p>${table}`, text: rows.map((r) => r.join(': ')).join('\n'), replyTo: data.email });
  sendMail({
    to: data.email, subject: `We received your admission enquiry (${ref}) – ${school}`,
    html: `<p>Dear ${esc(parent)},</p><p>Thank you for your interest in ${esc(school)}. We have received the admission enquiry for <b>${esc(data.studentName)}</b> (${esc(data.applyingClass)}).</p><p>Your reference number is <b>${esc(ref)}</b>. Your <b>tracking number</b> is <b>${esc(track)}</b>: enter it at <a href="${env.SITE_URL}/track?ref=${track}">${env.SITE_URL}/track</a> to see the status of your application at any time. Our admission team will get in touch with you shortly.</p><p>${esc(school)}${settings.contact.phone ? `<br>Phone: ${esc(settings.contact.phone)}` : ''}</p>`,
    text: `Dear ${parent},\n\nWe received the admission enquiry for ${data.studentName} (${data.applyingClass}). Your reference number is ${ref}. Tracking number: ${track} (${env.SITE_URL}/track?ref=${track}).\n\n${school}`,
  });
  return { ok: true, ref, track };
}, { limit: { limit: 6, windowMs: 60 * 60 * 1000, key: 'admission' } });
