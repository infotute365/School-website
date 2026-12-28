import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { KINDS } from '@/lib/inbox.js';
import { plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';
import { ENQUIRY_STATUSES } from '@/lib/resources.js';
import { APPLICATION_STATUSES, statusMessage } from '@/lib/careers.js';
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

export const GET = route(async ({ params, user }) => {
  const k = guard(params, user);
  const doc = await k.Model.findById(params.id).lean();
  if (!doc) throw new HttpError(404, 'Enquiry not found.');
  return { doc: plain(doc) };
}, { auth: 'user' });

// body: { status?, remark? }
export const PATCH = route(async ({ req, params, user, ip }) => {
  const k = guard(params, user);
  const { status, remark, notify } = await readJson(req, 10_000);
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
  if (note || changed) doc.remarks.push({ text: note || `Status changed to ${status}`, by: user.name, status: changed ? status : undefined, at: new Date() });
  if (params.kind === 'enquiries') doc.updatedBy = user.id;
  await doc.save();
  await logActivity({ user, action: 'update', resource: params.kind, docId: params.id, summary: `${changed ? `Status → ${status}` : 'Added remark'} (${doc.ref || doc.name})`, ip });
  let emailed = false;
  if (params.kind === 'job_applications' && changed && notify) {
    const msg = statusMessage(status, doc.vacancyTitle && !doc.general ? doc.vacancyTitle : '');
    if (msg) {
      const school = (await getSiteSettings()).general.schoolName || 'School';
      emailed = await sendMail({ to: doc.email, subject: `Your application – ${school}`, html: `<p>Dear ${esc(doc.name)},</p><p>${esc(msg)}</p><p>${esc(school)}</p>`, text: `Dear ${doc.name},\n\n${msg}\n\n${school}` });
      doc.remarks.push({ text: emailed ? 'Email sent to the candidate.' : 'Email to the candidate could not be sent (check SMTP settings).', by: 'System', at: new Date() });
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
