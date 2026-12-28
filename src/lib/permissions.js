// Client-safe. Permission keys are module names plus a few capability flags.
export const MODULES = [
  { key: 'pages', label: 'Pages & front-end editing' },
  { key: 'banners', label: 'Banners / sliders' },
  { key: 'messages', label: 'Leadership messages (Chairman, Principal, …)' },
  { key: 'notices', label: 'Notice board' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'events', label: 'Events' },
  { key: 'calendar', label: 'Academic calendar' },
  { key: 'news', label: 'News & activities' },
  { key: 'toppers', label: 'Toppers' },
  { key: 'awards', label: 'Awards & achievements' },
  { key: 'alumni', label: 'Alumni' },
  { key: 'council', label: 'Student council' },
  { key: 'tenders', label: 'Tenders' },
  { key: 'tender_queries', label: 'Tender queries' },
  { key: 'careers', label: 'Careers (vacancies)' },
  { key: 'job_applications', label: 'Job applications' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'staff', label: 'Staff' },
  { key: 'documents', label: 'Mandatory documents' },
  { key: 'enquiries', label: 'Admission enquiries' },
  { key: 'contact_enquiries', label: 'Contact enquiries' },
  { key: 'settings', label: 'Website settings, menu, footer, SEO, Facebook' },
  { key: 'users', label: 'Users & roles' },
  { key: 'backup', label: 'Backup & restore' },
  { key: 'cleanup', label: 'Data clean-up (delete old records by date)' },
  { key: 'activity', label: 'Activity logs' },
];

export const FLAGS = [
  { key: 'publish', label: 'Publish directly (no approval needed)' },
  { key: 'approve', label: 'Approve / reject submitted changes' },
  { key: 'versions', label: 'View & restore version history' },
];

const ALL = [...MODULES.map((m) => m.key), ...FLAGS.map((f) => f.key)];

export const DEFAULT_ROLES = {
  super_admin: {
    name: 'Super Admin',
    description: 'Full access to every module, users, roles and backups.',
    permissions: ALL,
  },
  admin: {
    name: 'Administrator',
    description: 'Manages website content and enquiries. Approves editors\' changes.',
    permissions: ALL.filter((p) => !['users', 'backup'].includes(p)),
  },
  content_editor: {
    name: 'Content Editor',
    description: 'Manages notices, events, gallery and website content. Changes need an Administrator\'s approval.',
    permissions: ['pages', 'banners', 'messages', 'notices', 'gallery', 'events', 'calendar', 'news', 'toppers', 'awards', 'alumni', 'council', 'tenders', 'careers'],
  },
  admission_manager: {
    name: 'Admission Manager',
    description: 'Manages admission and contact enquiries.',
    permissions: ['enquiries', 'contact_enquiries'],
  },
};

export function can(user, perm) {
  return !!user && Array.isArray(user.permissions) && user.permissions.includes(perm);
}

export function canAny(user, perms) {
  return perms.some((p) => can(user, p));
}
