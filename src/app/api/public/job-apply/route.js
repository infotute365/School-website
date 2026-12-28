import { newTrackCode } from '@/lib/track.js';
import { env } from '@/lib/env.js';
import { route, HttpError, isOid } from '@/lib/api.js';
import { Vacancy, JobApplication } from '@/models/index.js';
import { JOB_APPLY_FIELDS } from '@/lib/forms.js';
import { validateOrThrow, ValidationError } from '@/lib/validate.js';
import { verifyCaptcha } from '@/lib/ratelimit.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { saveUpload } from '@/lib/storage.js';
import { vacancyState } from '@/lib/careers.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// multipart/form-data: the form fields, `cv` (file), optional `vacancy` (id; empty = general application)
export const POST = route(async ({ req, ip }) => {
  let form;
  try { form = await req.formData(); } catch { throw new HttpError(400, 'Could not read the form.'); }
  const body = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
  if (body.website) return { ok: true };
  if (!(Number(body.elapsed) >= 4000)) throw new HttpError(429, 'Please review your application and submit again.');
  if (!verifyCaptcha(body.captchaToken, body.captchaAnswer)) throw new HttpError(422, 'The answer to the security question is incorrect or has expired. Please try again.');
  const d = validateOrThrow(JOB_APPLY_FIELDS.filter((f) => f.type !== 'file'), body);

  let vac = null;
  if (body.vacancy) {
    if (!isOid(body.vacancy)) throw new HttpError(400, 'Unknown vacancy.');
    vac = await Vacancy.findOne({ _id: body.vacancy, published: true }).lean();
    if (!vac) throw new HttpError(404, 'Vacancy not found.');
    if (vacancyState(vac) !== 'open') throw new HttpError(422, 'Applications for this vacancy are closed.');
    if (await JobApplication.exists({ vacancy: vac._id, email: d.email.toLowerCase(), createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } })) throw new HttpError(409, 'You have already applied for this post with this email address.');
  }

  const cv = form.get('cv');
  if (!cv || typeof cv === 'string' || !cv.size) throw new ValidationError([{ path: 'cv', message: 'Please attach your CV.' }]);
  if (cv.size > 5 * 1024 * 1024) throw new HttpError(413, 'The CV is larger than 5 MB.');
  const saved = await saveUpload(cv, 'office', { private: true });

  const track = newTrackCode('JOB');
  await JobApplication.create({
    ...d, track, email: d.email.toLowerCase(), vacancy: vac?._id, vacancyTitle: vac?.title || 'General application', general: !vac,
    cvFile: saved.url, cvName: saved.name, ip,
  });
  const settings = await getSiteSettings();
  const school = settings.general.schoolName || 'School';
  const post = vac?.title || 'General application';
  sendMail({
    to: adminRecipients(settings), replyTo: d.email, subject: `Job application: ${post} – ${d.name}`,
    html: `<p><b>New application</b> for <b>${esc(post)}</b></p><p>${esc(d.name)} · ${esc(d.email)} · ${esc(d.phone)}<br>${esc(d.qualification)}${d.experience ? ` · ${esc(d.experience)} yrs` : ''}</p><p>Open Admin → Job applications to read the CV and update the status.</p>`,
    text: `New application for ${post}\n${d.name} ${d.email} ${d.phone}\n${d.qualification}\n\nOpen Admin → Job applications to read the CV.`,
  });
  sendMail({
    to: d.email, subject: `We received your application – ${school}`,
    html: `<p>Dear ${esc(d.name)},</p><p>Thank you for applying for <b>${esc(post)}</b> at ${esc(school)}. We have received your application and CV. Shortlisted candidates will be contacted.</p><p>Your tracking number is <b>${esc(track)}</b>. Check the status of your application at <a href="${env.SITE_URL}/track?ref=${track}">${env.SITE_URL}/track</a>.</p>`,
    text: `Dear ${d.name},\n\nThank you for applying for ${post} at ${school}. We have received your application. Shortlisted candidates will be contacted. Tracking number: ${track} (${env.SITE_URL}/track?ref=${track}).`,
  });
  return { ok: true, track };
}, { limit: { limit: 6, windowMs: 60 * 60 * 1000, key: 'job-apply' } });
