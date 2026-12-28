// Full-site JSON backup / restore. Uses relative imports so scripts/backup.mjs can share it.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import * as M from '../models/index.js';

export const BACKUP_COLLECTIONS = {
  roles: M.Role, users: M.AdminUser, settings: M.WebsiteSettings, seo: M.SEOSettings, facebook: M.FacebookSettings,
  pages: M.Page, banners: M.Banner, notices: M.Notice, albums: M.GalleryAlbum, images: M.GalleryImage,
  enquiries: M.AdmissionEnquiry, contact_enquiries: M.ContactEnquiry, teachers: M.Teacher, staff: M.Staff,
  chairman: M.ChairmanMessage, principal: M.PrincipalMessage, leaders: M.Leader, documents: M.MandatoryDocument, toppers: M.Topper, alumni: M.Alumnus, council: M.CouncilMember, tenders: M.Tender, tender_queries: M.TenderQuery, tender_subscribers: M.TenderSubscriber, vacancies: M.Vacancy, job_applications: M.JobApplication, vacancy_subscribers: M.VacancySubscriber,
  events: M.Event, awards: M.Award, news: M.News, calendar: M.CalendarEvent, changes: M.ChangeRequest, revisions: M.Revision,
  activity: M.ActivityLog, counters: M.Counter,
};

const SELECT_SECRETS = { users: '+passwordHash', facebook: '+accessTokenEnc' };

export async function exportAll() {
  const out = { app: 'school-cms', version: 1, createdAt: new Date().toISOString(), collections: {} };
  for (const [key, Model] of Object.entries(BACKUP_COLLECTIONS)) {
    const q = Model.find();
    if (SELECT_SECRETS[key]) q.select(SELECT_SECRETS[key]);
    out.collections[key] = JSON.parse(JSON.stringify(await q.lean()));
  }
  return out;
}

export async function writeBackupFile(dir, keep = 14) {
  const data = await exportAll();
  await fs.mkdir(dir, { recursive: true });
  const name = `school-cms-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json.gz`;
  const file = path.join(dir, name);
  await fs.writeFile(file, zlib.gzipSync(JSON.stringify(data)));
  // simple rotation: keep the newest N
  const all = (await fs.readdir(dir)).filter((f) => f.startsWith('school-cms-backup-')).sort();
  for (const old of all.slice(0, Math.max(0, all.length - keep))) await fs.unlink(path.join(dir, old)).catch(() => {});
  return { file, counts: Object.fromEntries(Object.entries(data.collections).map(([k, v]) => [k, v.length])) };
}

export function validateBackup(b) {
  if (!b || b.app !== 'school-cms' || typeof b.collections !== 'object') return 'This is not a School CMS backup file.';
  const users = b.collections.users;
  if (!Array.isArray(users) || !users.some((u) => u.role === 'super_admin' && u.active !== false && u.passwordHash)) {
    return 'The backup has no active Super Admin account, so restoring it would lock everyone out.';
  }
  return null;
}

// Replaces every collection present in the backup. Callers should write a safety backup first.
export async function restoreAll(b, { skip = [] } = {}) {
  const counts = {};
  for (const [key, Model] of Object.entries(BACKUP_COLLECTIONS)) {
    const docs = b.collections[key];
    if (!Array.isArray(docs) || skip.includes(key)) continue;
    await Model.deleteMany({});
    if (docs.length) await Model.insertMany(docs, { ordered: false });
    counts[key] = docs.length;
  }
  return counts;
}
