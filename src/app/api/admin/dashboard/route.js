import { route } from '@/lib/api.js';
import {
  AdmissionEnquiry, Notice, Event, Teacher, Staff, GalleryAlbum, ChangeRequest, ActivityLog, ContactEnquiry, Page, CalendarEvent,
} from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { today } from '@/lib/site.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ user }) => {
  const now = today();
  const canAdm = can(user, 'enquiries');
  const canContact = can(user, 'contact_enquiries');
  const zero = Promise.resolve(0);
  const [enq, newEnq, notices, events, teachers, staff, albums, pending, contactNew, drafts, calendar, contactTotal] = await Promise.all([
    canAdm ? AdmissionEnquiry.countDocuments() : zero, canAdm ? AdmissionEnquiry.countDocuments({ status: 'new' }) : zero,
    Notice.countDocuments({ published: true, $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }] }),
    Event.countDocuments({ published: true, $or: [{ date: { $gte: now } }, { endDate: { $gte: now } }] }),
    Teacher.countDocuments(), Staff.countDocuments(), GalleryAlbum.countDocuments(),
    ChangeRequest.countDocuments({ status: 'pending', ...(can(user, 'approve') ? {} : { requestedBy: user.id }) }),
    canContact ? ContactEnquiry.countDocuments({ status: 'new' }) : zero, Page.countDocuments({ 'draft.exists': true }),
    CalendarEvent.countDocuments({ published: true, startDate: { $gte: now } }),
    canContact ? ContactEnquiry.countDocuments() : zero,
  ]);
  const recent = can(user, 'activity') || can(user, 'publish')
    ? (await ActivityLog.find({ action: { $nin: ['login-failed'] } }).sort({ at: -1 }).limit(12).lean()).map((r) => plain(r)) : [];
  const recentContact = canContact
    ? (await ContactEnquiry.find().select('name subject status createdAt').sort({ createdAt: -1 }).limit(5).lean()).map((r) => plain(r)) : [];
  const recentEnq = canAdm
    ? (await AdmissionEnquiry.find().select('ref studentName applyingClass status createdAt').sort({ createdAt: -1 }).limit(5).lean()).map((r) => plain(r)) : [];
  // "New enquiries" = new admission enquiries + new contact-us messages (only those this user may see)
  return { stats: { enquiries: enq, contactTotal, newAdmission: newEnq, newContact: contactNew, newEnquiries: newEnq + contactNew, notices, events, teachers, staff, albums, pending, contactNew, drafts, calendar }, recent, recentEnq, recentContact };
}, { auth: 'user' });
