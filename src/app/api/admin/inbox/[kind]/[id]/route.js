import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { KINDS } from '@/lib/inbox.js';
import { plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';
import { ENQUIRY_STATUSES } from '@/lib/resources.js';
import { APPLICATION_STATUSES } from '@/lib/careers.js';
import { TRACK_KINDS, statusEmailText, newTrackCode } from '@/lib/track.js';
import { env } from '@/lib/env.js';
import { sendMail, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

function guard(params, user) {
  const k = KINDS[params.kind];
  if (!k) throw new HttpError(404, 'Unknown list.');
  if (!can(user, params.kind)) throw new HttpError(403, 'You do not have permission to do this.');
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  return k;
}

const PREFIX_OF = { enquiries: 'ADM', contact_enquiries: 'MSG', tender_queries: 'TQ', job_applications: 'JOB' };

export const GET = route(async ({ params, user }) => {
  const k = guard(params, user);
  const doc = await k.Model.findById(params.id).lean();
  if (!doc) throw new HttpError(404, 'Enquiry not found.');
  if (!doc.track && PREFIX_OF[params.kind]) { // older records get a tracking number the first time staff open them
    doc.track = newTrackCode(PREFIX_OF[params.kind]);
    await k.Model.updateOne({ _id: doc._id, track: { $exists: false } }, { $set: { track: doc.track } });
  }
  return { doc: plain(doc) };
}, { auth: 'user' });

// body: { status?, remark? }
export const PATCH = route(async ({ req, params, user, ip }) => {
  const k = guard(params, user);
  const { status, remark, notify, public: isPublic } = await readJson(req, 10_000);
  const doc = await k.Model.findById(params.id);
  if (!doc) throw new HttpError(404, 'Enquiry not found.');
  const valid = params.kind === 'enquiries' ? ENQUIRY_STATUSES.map((s) => s[0]) : params.kind === 'job_applications' ? APPLICATION_STATUSES.map((s) => s[0]) : ['new', 'replied', 'closed'];
  const note = String(remark || '').trim().slice(0, 1000);
  if (status !== undefined) {
    if (!valid.includes(status)) throw new HttpError(422, 'Invalid status.');
  }
  if (status === undefined && !note) throw new HttpError(422, 'Nothing to update.');
  const changed = status !== undefined && status !== doc.status;
  if (changed) doc.status = status;
  if (note || changed) doc.remarks.push({ text: note || `Status changed to ${status}`, by: user.name, status: changed ? status : undefined, public: !!(note && isPublic), at: new Date() });
  if (params.kind === 'enquiries') doc.updatedBy = user.id;
  await doc.save();
  await logActivity({ user, action: 'update', resource: params.kind, docId: params.id, summary: `${changed ? `Status → ${status}` : 'Added remark'} (${doc.ref || doc.name})`, ip });
  let emailed = false;
  const prefix = PREFIX_OF[params.kind];
  if (prefix && changed && notify && doc.email) {
    const ctx = params.kind === 'job_applications' ? (doc.general ? '' : doc.vacancyTitle) : params.kind === 'enquiries' ? doc.studentName : params.kind === 'tender_queries' ? doc.tenderNo : doc.subject;
    const line = statusEmailText(prefix, status, ctx);
    if (line) {
      const school = (await getSiteSettings()).general.schoolName || 'School';
      const who = doc.name || doc.fatherName || doc.motherName || doc.guardianName || '';
      const link = doc.track ? `${env.SITE_URL}/track?ref=${doc.track}` : '';
      const pub = note && isPublic ? note : '';
      emailed = await sendMail({
        to: doc.email, subject: `Update on your ${TRACK_KINDS[prefix].label.toLowerCase()} – ${school}`,
        html: `<p>Dear ${esc(who)},</p><p>${esc(line)}</p>${pub ? `<p><b>Message from the school:</b><br>${esc(pub).replace(/\n/g, '<br>')}</p>` : ''}${link ? `<p>Track the status: <a href="${link}">${link}</a> (tracking number ${esc(doc.track)})</p>` : ''}<p>${esc(school)}</p>`,
        text: `Dear ${who},\n\n${line}${pub ? `\n\nMessage from the school: ${pub}` : ''}${link ? `\n\nTrack the status: ${link}` : ''}\n\n${school}`,
      });
      doc.remarks.push({ text: emailed ? 'Email sent to the applicant.' : 'Email to the applicant could not be sent (check SMTP settings).', by: 'System', at: new Date() });
      await doc.save();
    }
  }
  return { doc: plain(doc), emailed };
}, { auth: 'user' });

export const DELETE = route(async ({ params, user, ip }) => {
  const k = guard(params, user);
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can delete enquiries.');
  const doc = await k.Model.findByIdAndDelete(params.id);
  if (doc?.cvFile) { const { removeFile } = await import('@/lib/storage.js'); await removeFile(doc.cvFile); }
  if (doc) await logActivity({ user, action: 'delete', resource: params.kind, docId: params.id, summary: `Deleted enquiry ${doc.ref || doc.name}`, ip });
  return { deleted: true };
}, { auth: 'user' });
