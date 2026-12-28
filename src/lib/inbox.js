// Shared filter builder for admission / contact enquiry lists and their CSV export.
import { AdmissionEnquiry, ContactEnquiry, TenderQuery, JobApplication } from '../models/index.js';
import { escapeRegex } from './text.js';

export const KINDS = {
  enquiries: {
    Model: AdmissionEnquiry,
    searchFields: ['studentName', 'fatherName', 'motherName', 'guardianName', 'phone', 'email', 'ref'],
    csv: [
      { label: 'Reference', key: 'ref' }, { label: 'Submitted', get: (r) => r.createdAt }, { label: 'Status', key: 'status' },
      { label: 'Student name', key: 'studentName' }, { label: 'Date of birth', get: (r) => r.dob }, { label: 'Gender', key: 'gender' },
      { label: 'Applying for class', key: 'applyingClass' }, { label: 'Father', key: 'fatherName' }, { label: 'Mother', key: 'motherName' }, { label: 'Guardian', key: 'guardianName' }, { label: 'Phone', key: 'phone' },
      { label: 'Email', key: 'email' }, { label: 'Address', key: 'address' }, { label: 'Previous school', key: 'previousSchool' }, { label: 'Heard about us via', key: 'hearAbout' },
      { label: 'Message', key: 'message' },
      { label: 'Follow-up remarks', get: (r) => (r.remarks || []).map((x) => `[${new Date(x.at).toISOString().slice(0, 10)} ${x.by}] ${x.text}`).join(' | ') },
    ],
  },
  contact_enquiries: {
    Model: ContactEnquiry,
    searchFields: ['name', 'email', 'phone', 'subject', 'message'],
    csv: [
      { label: 'Submitted', get: (r) => r.createdAt }, { label: 'Status', key: 'status' }, { label: 'Name', key: 'name' },
      { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Subject', key: 'subject' }, { label: 'Message', key: 'message' },
    ],
  },
};

KINDS.tender_queries = {
  Model: TenderQuery,
  searchFields: ['firm', 'name', 'email', 'phone', 'tenderNo', 'tenderTitle', 'message'],
  csv: [
    { label: 'Submitted', get: (r) => r.createdAt }, { label: 'Status', key: 'status' }, { label: 'Tender no.', key: 'tenderNo' }, { label: 'Tender', key: 'tenderTitle' },
    { label: 'Type', get: (r) => (r.type === 'eoi' ? 'Expression of interest' : 'Pre-bid query') }, { label: 'Firm', key: 'firm' }, { label: 'Contact person', key: 'name' },
    { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Message', key: 'message' },
    { label: 'Follow-up remarks', get: (r) => (r.remarks || []).map((x) => `[${new Date(x.at).toISOString().slice(0, 10)} ${x.by}] ${x.text}`).join(' | ') },
  ],
};

KINDS.job_applications = {
  Model: JobApplication,
  searchFields: ['name', 'email', 'phone', 'vacancyTitle', 'qualification', 'currentOrg'],
  csv: [
    { label: 'Received', get: (r) => r.createdAt }, { label: 'Status', key: 'status' }, { label: 'Post applied for', key: 'vacancyTitle' }, { label: 'Name', key: 'name' },
    { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Qualification', key: 'qualification' }, { label: 'Experience (years)', key: 'experience' },
    { label: 'Present organisation', key: 'currentOrg' }, { label: 'Cover note', key: 'coverNote' },
    { label: 'Follow-up remarks', get: (r) => (r.remarks || []).map((x) => `[${new Date(x.at).toISOString().slice(0, 10)} ${x.by}] ${x.text}`).join(' | ') },
  ],
};

export function buildInboxFilter(kind, sp) {
  const k = KINDS[kind];
  const f = {};
  const q = (sp.get('q') || '').trim().slice(0, 100);
  if (q) f.$or = k.searchFields.map((n) => ({ [n]: { $regex: escapeRegex(q), $options: 'i' } }));
  if (sp.get('status')) f.status = sp.get('status');
  if (kind === 'job_applications' && /^[a-f0-9]{24}$/i.test(sp.get('vacancy') || '')) f.vacancy = sp.get('vacancy');
  if (kind === 'enquiries' && sp.get('class')) f.applyingClass = sp.get('class');
  const from = sp.get('from');
  const to = sp.get('to');
  if (from || to) {
    f.createdAt = {};
    if (from && !isNaN(new Date(from))) f.createdAt.$gte = new Date(from);
    if (to && !isNaN(new Date(to))) f.createdAt.$lte = new Date(new Date(to).getTime() + 86400000 - 1);
    if (!Object.keys(f.createdAt).length) delete f.createdAt;
  }
  return f;
}
