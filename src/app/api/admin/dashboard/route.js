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
  const [enq, newEnq, notices, events, teachers, staff, albums, pending, contactNew, drafts, calendar] = await Promise.all([
    AdmissionEnquiry.countDocuments(), AdmissionEnquiry.countDocuments({ status: 'new' }),
    Notice.countDocuments({ published: true, $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }] }),
    Event.countDocuments({ published: true, $or: [{ date: { $gte: now } }, { endDate: { $gte: now } }] }),
    Teacher.countDocuments(), Staff.countDocuments(), GalleryAlbum.countDocuments(),
    ChangeRequest.countDocuments({ status: 'pending', ...(can(user, 'approve') ? {} : { requestedBy: user.id }) }),
    ContactEnquiry.countDocuments({ status: 'new' }), Page.countDocuments({ 'draft.exists': true }),
    CalendarEvent.countDocuments({ published: true, startDate: { $gte: now } }),
  ]);
  const recent = can(user, 'activity') || can(user, 'publish')
    ? (await ActivityLog.find({ action: { $nin: ['login-failed'] } }).sort({ at: -1 }).limit(12).lean()).map((r) => plain(r)) : [];
  const recentEnq = can(user, 'enquiries')
    ? (await AdmissionEnquiry.find().select('ref studentName applyingClass status createdAt').sort({ createdAt: -1 }).limit(5).lean()).map((r) => plain(r)) : [];
  return { stats: { enquiries: enq, newEnquiries: newEnq, notices, events, teachers, staff, albums, pending, contactNew, drafts, calendar }, recent, recentEnq };
}, { auth: 'user' });
