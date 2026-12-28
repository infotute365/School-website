// Read-side data layer for the public website (server only). Everything returned is plain JSON.
import {
  WebsiteSettings, SEOSettings, Page, Banner, Notice, Event, News, GalleryAlbum, GalleryImage,
  Topper, Teacher, CalendarEvent, Award, Leader, ChangeRequest, Alumnus, CouncilMember, Tender, Vacancy,
} from '@/models/index.js';
import { connectDB } from './db.js';
import { parseRoles } from './alumniRoles.js';
import { excerpt, stripHtml } from './utils.js';
import { plain, SETTINGS_DEFAULTS } from './content.js';
import { escapeRegex } from './text.js';
import { sessionOf, inSession, overlapsSession } from './session.js';

const TZ = process.env.SITE_TZ || 'Asia/Kolkata';

// "today" as UTC midnight of the school's local calendar date — matches how date inputs are stored.
export function today() {
  const ymd = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  return new Date(ymd + 'T00:00:00.000Z');
}

/** Current academic session range ({ label, start, end, variants }) or null when filtering is off. */
export async function getSessionRange() {
  return sessionOf((await getSiteSettings()).general);
}

export function noticeStatus(n, now = today()) {
  return n.expiryDate && new Date(n.expiryDate) < now ? 'expired' : 'active';
}

export async function getSiteSettings() {
  await connectDB();
  const d = await WebsiteSettings.findOne({ key: 'main' }).lean();
  const j = d ? JSON.parse(JSON.stringify(d)) : {};
  return {
    general: { ...SETTINGS_DEFAULTS.general, ...(j.general || {}) },
    contact: { ...SETTINGS_DEFAULTS.contact, ...(j.contact || {}) },
    social: { ...SETTINGS_DEFAULTS.social, ...(j.social || {}) },
    nav: { items: j.nav?.items || [] },
    footer: { ...SETTINGS_DEFAULTS.footer, ...(j.footer || {}) },
    theme: { ...SETTINGS_DEFAULTS.theme, ...(j.theme || {}) },
  };
}

export async function getSeo() {
  await connectDB();
  const d = await SEOSettings.findOne({ key: 'main' }).lean();
  return { titleTemplate: '%s', defaultTitle: '', defaultDescription: '', keywords: '', ogImage: '', googleVerification: '', robotsIndex: true, overrides: [], ...(d ? JSON.parse(JSON.stringify(d)) : {}) };
}

/**
 * mode: 'live' | 'draft' | 'cr:<id>' (a pending approval request). Draft/CR modes must only be
 * requested after the caller has verified the visitor is a signed-in admin.
 */
export async function getPageForRender(slug, mode = 'live') {
  await connectDB();
  const page = await Page.findOne({ slug }).lean();
  if (!page) return null;
  const p = plain(page);
  let sections = p.sections;
  let title = p.title;
  let seo = p.seo || {};
  let state = { hasDraft: !!p.draft?.exists, savedAt: p.draft?.savedAt || null, savedByName: p.draft?.savedByName || '', pendingRequest: p.draft?.pendingRequest || null, lastRejection: p.draft?.lastRejection || '' };

  if (mode === 'draft' && p.draft?.exists) {
    sections = p.draft.sections || [];
    title = p.draft.title || title;
    seo = p.draft.seo || seo;
  } else if (mode.startsWith('cr:')) {
    const cr = await ChangeRequest.findOne({ _id: mode.slice(3), resource: 'pages', docId: slug }).lean();
    if (cr?.data) { sections = cr.data.sections || []; title = cr.data.title || title; seo = cr.data.seo || seo; }
  } else if (mode === 'live' && !p.published) {
    return { ...p, hidden: true, sections: [], title, seo, state };
  }
  return { id: p.id, slug: p.slug, title, seo, sections, published: p.published, system: p.system, state };
}

const published = { published: true };

export async function getBanners() {
  return plain2(await Banner.find({ active: true, placement: 'home' }).sort({ order: 1, createdAt: -1 }).lean());
}

// Published leadership messages in display order (used by the homepage section, /leadership and the message pages)
export async function getLeaders({ homeOnly = false } = {}) {
  const rows = await Leader.find({ ...published, ...(homeOnly ? { showOnHome: { $ne: false } } : {}) }).sort({ order: 1, createdAt: 1 }).lean();
  return plain2(rows);
}
export const getMessages = () => getLeaders({ homeOnly: true });

// /chairman-message and /principal-message stay valid: match by slug, else by designation
export async function getLeaderByKey(key) {
  const direct = await Leader.findOne({ ...published, slug: key }).lean();
  if (direct) return plain(direct);
  const alt = await Leader.findOne({ ...published, designation: { $regex: `^${escapeRegex(key)}$`, $options: 'i' } }).sort({ order: 1 }).lean();
  return alt ? plain(alt) : null;
}

function activeNoticeFilter(now = today()) {
  return { ...published, publishDate: { $lte: new Date(now.getTime() + 86400000 - 1) } };
}

export async function getHomeNotices(limit = 12) {
  const now = today();
  const r = await getSessionRange();
  const rows = await Notice.find({ ...activeNoticeFilter(now), ...(r && { publishDate: { $gte: r.start, $lte: new Date(Math.min(r.end.getTime(), now.getTime() + 86400000 - 1)) } }), $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: now } }] })
    .sort({ pinned: -1, important: -1, publishDate: -1 }).limit(limit).lean();
  // Send a short plain-text blurb instead of the full rich-text body.
  return plain2(rows).map(({ description, ...n }) => ({ ...n, blurb: excerpt(stripHtml(description || ''), 110), status: 'active' }));
}

/** Open tenders for the homepage section, soonest closing first. */
export async function getHomeTenders(limit = 4) {
  const now = new Date();
  const rows = await Tender.find({ ...published, outcome: '', publishDate: { $lte: now }, closingDate: { $gte: now } }).select('tenderNo title slug category closingDate publishDate corrigenda').sort({ closingDate: 1 }).limit(limit).lean();
  return plain2(rows).map(({ corrigenda, ...t }) => ({ ...t, hasCorrigendum: (corrigenda || []).length > 0 }));
}

/** Open vacancies for the homepage section, soonest closing first. */
export async function getHomeVacancies(limit = 4) {
  const now = new Date();
  const rows = await Vacancy.find({ ...published, publishDate: { $lte: now }, closingDate: { $gte: now } }).select('title slug department jobType posts closingDate publishDate').sort({ closingDate: 1 }).limit(limit).lean();
  return plain2(rows);
}

export async function getUpcomingEvents(limit = 9) {
  const now = today();
  const r = await getSessionRange();
  const sess = overlapsSession(r, 'date', 'endDate');
  const up = await Event.find({ ...published, ...sess, $and: [...(sess.$and || []), { $or: [{ date: { $gte: now } }, { endDate: { $gte: now } }] }] }).select('-description -photos').sort({ date: 1 }).limit(limit).lean();
  if (up.length) return plain2(up);
  // Nothing upcoming — show the most recent past events instead of an empty block.
  return plain2(await Event.find({ ...published, ...sess }).select('-description -photos').sort({ date: -1 }).limit(Math.min(limit, 3)).lean()).map((e) => ({ ...e, past: true }));
}

export async function getLatestNews(limit = 9) {
  const r = await getSessionRange();
  return plain2(await News.find({ ...published, ...inSession(r, 'date') }).select('-content').sort({ date: -1 }).limit(limit).lean());
}

export const albumSession = (r) => (r ? { $or: [{ eventDate: { $gte: r.start, $lte: r.end } }, { eventDate: null, createdAt: { $gte: r.start, $lte: r.end } }] } : {});

export async function getFeaturedGallery(limit = 12) {
  const r = await getSessionRange();
  const sess = albumSession(r);
  let albums = await GalleryAlbum.find({ ...published, ...sess, featured: true }).select('_id title slug').lean();
  if (!albums.length) albums = await GalleryAlbum.find({ ...published, ...sess }).sort({ eventDate: -1 }).limit(4).select('_id title slug').lean();
  const map = Object.fromEntries(albums.map((a) => [String(a._id), a]));
  const imgs = await GalleryImage.find({ album: { $in: albums.map((a) => a._id) }, type: 'image' }).sort({ createdAt: -1 }).limit(limit).lean();
  return plain2(imgs).map((i) => ({ ...i, albumTitle: map[i.album]?.title, albumSlug: map[i.album]?.slug }));
}

export async function getFeaturedToppers(limit = 12) {
  const r = await getSessionRange();
  return plain2(await Topper.find({ ...published, ...(r && { academicYear: { $in: r.variants } }), featured: true }).sort({ academicYear: -1, rank: 1 }).limit(limit).lean());
}

export async function getFeaturedTeachers(limit = 12) {
  let rows = await Teacher.find({ ...published, featured: true }).select('-bio').sort({ order: 1 }).limit(limit).lean();
  if (!rows.length) rows = await Teacher.find(published).select('-bio').sort({ order: 1 }).limit(limit).lean();
  return plain2(rows);
}

export async function getUpcomingCalendar(limit = 12) {
  const now = today();
  const r = await getSessionRange();
  return plain2(await CalendarEvent.find({ ...published, ...inSession(r, 'startDate'), $or: [{ startDate: { $gte: now } }, { endDate: { $gte: now } }] }).sort({ startDate: 1 }).limit(limit).lean());
}

/** Awards for lists: no long description. `homeOnly` → only those flagged for the homepage. */
export async function getAwards({ homeOnly = false, limit = 400 } = {}) {
  const rows = await Award.find({ ...published, ...(homeOnly && { showOnHome: true }) }).select('-description -photos').sort({ featured: -1, year: -1, order: 1, createdAt: -1 }).limit(limit).lean();
  return plain2(rows);
}

const ALUMNI_PRIVATE = '-email -phone -message -ip -source';
export async function getAlumni() {
  return plain2(await Alumnus.find(published).select(`${ALUMNI_PRIVATE} -story -achievements`).sort({ featured: -1, batch: -1, order: 1, name: 1 }).limit(1500).lean());
}
/** One approved alumnus by slug (or id for older entries without a slug) + batch-mates. */
export async function getAlumnus(key) {
  const k = String(key || '');
  const q = /^[a-f0-9]{24}$/i.test(k) ? { $or: [{ slug: k }, { _id: k }] } : { slug: k };
  const row = await Alumnus.findOne({ ...published, ...q }).select(ALUMNI_PRIVATE).lean();
  if (!row) return null;
  const a = plain2([row])[0];
  const mates = plain2(await Alumnus.find({ ...published, batch: a.batch, _id: { $ne: row._id } }).select('name slug photo role profession').sort({ order: 1, name: 1 }).limit(12).lean());
  return { alumnus: a, mates };
}
export async function getAlumniRoles() {
  const s = await getSiteSettings();
  return parseRoles(s.general.alumniRoles);
}

/** Council of one session (defaults to the current session, else the newest one) + the list of sessions to offer. */
export async function getCouncil(wanted) {
  const r = await getSessionRange();
  const sessions = (await CouncilMember.distinct('session', published)).sort().reverse();
  const current = (r && sessions.find((x) => r.variants.includes(x))) || sessions[0] || '';
  const session = sessions.includes(wanted) ? wanted : current;
  const members = session ? plain2(await CouncilMember.find({ ...published, session }).sort({ order: 1, createdAt: 1 }).lean()) : [];
  return { session, sessions, current, members };
}

export async function getAwardStats() {
  const [total, high, sports, years] = await Promise.all([
    Award.countDocuments(published),
    Award.countDocuments({ ...published, level: { $in: ['national', 'international'] } }),
    Award.countDocuments({ ...published, category: 'sports' }),
    Award.distinct('year', published),
  ]);
  return { total, high, sports, years: years.length };
}

export async function getHomeAwards() {
  const [items, stats] = await Promise.all([getAwards({ homeOnly: true, limit: 60 }), getAwardStats()]);
  return { items, stats };
}

const iso = (d) => new Date(d).toISOString().slice(0, 10);

/**
 * Unified feed for the academic calendar: calendar entries plus public events, as plain
 * date-only (YYYY-MM-DD) items covering roughly six months back to eighteen months ahead.
 */
export async function getCalendarFeed() {
  const now = today();
  const r = await getSessionRange();
  const from = r ? r.start : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6, 1));
  const to = r ? new Date(r.end.getTime() + 1) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 18, 1));
  const [cal, ev] = await Promise.all([
    CalendarEvent.find({ ...published, startDate: { $lt: to }, $or: [{ endDate: { $gte: from } }, { startDate: { $gte: from } }] }).sort({ startDate: 1 }).limit(600).lean(),
    Event.find({ ...published, date: { $lt: to }, $or: [{ endDate: { $gte: from } }, { date: { $gte: from } }] }).select('title slug date endDate time location').sort({ date: 1 }).limit(300).lean(),
  ]);
  const items = [
    ...cal.map((e) => ({ id: String(e._id), kind: 'calendar', title: e.title, type: e.type || 'other', start: iso(e.startDate), end: iso(e.endDate || e.startDate), note: e.description || '' })),
    ...ev.map((e) => ({ id: String(e._id), kind: 'event', title: e.title, type: 'event', start: iso(e.date), end: iso(e.endDate || e.date), note: [e.time, e.location].filter(Boolean).join(' · '), href: e.slug ? `/events/${e.slug}` : '' })),
  ];
  return { items: items.sort((a, b) => a.start.localeCompare(b.start)), today: iso(now) };
}

const LOADERS = {
  banners: getBanners, messages: getMessages, notices: getHomeNotices, events: getUpcomingEvents, news: getLatestNews,
  gallery: getFeaturedGallery, toppers: getFeaturedToppers, teachers: getFeaturedTeachers, calendar: getCalendarFeed, awards: getHomeAwards, tenders: getHomeTenders, vacancies: getHomeVacancies,
};

export const DYNAMIC_KEYS = Object.keys(LOADERS);

export async function getDynamicData(keys = []) {
  await connectDB();
  const wanted = [...new Set(keys)].filter((k) => LOADERS[k]);
  const vals = await Promise.all(wanted.map((k) => LOADERS[k]()));
  return Object.fromEntries(wanted.map((k, i) => [k, vals[i]]));
}

export function plain2(rows) {
  return rows.map((r) => plain(r));
}

// -------- listing helpers used by public module pages ------------------------------------------
export function pageParams(sp, size = 12) {
  const page = Math.max(1, parseInt(sp?.page || '1', 10) || 1);
  return { page, size, skip: (page - 1) * size };
}

export { escapeRegex };
