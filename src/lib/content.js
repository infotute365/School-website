// The change pipeline: every content mutation goes through here so that
//   • validation / sanitising is identical for the admin panel and the front-end editor
//   • users without the "publish" permission produce a pending ChangeRequest instead of a live change (approval workflow)
//   • every applied change is recorded as a Revision (version history) and as an ActivityLog entry
import {
  MODELS, Revision, ChangeRequest, Page, GalleryImage, GalleryAlbum,
  WebsiteSettings, SEOSettings, FacebookSettings,
} from '@/models/index.js';
import { RESOURCES } from './resources.js';
import { SETTINGS_GROUPS } from './settingsForms.js';
import { validateOrThrow, sanitizeSections, sanitizeSeo, ValidationError } from './validate.js';
import { slugify, excerpt } from './utils.js';
import { can } from './permissions.js';
import { HttpError, isOid } from './api.js';
import { logActivity } from './audit.js';
import { removeFile } from './storage.js';
import { encrypt } from './crypto.js';
import { DEFAULT_ALUMNI_ROLES } from './alumniRoles.js';

// ------------------------------------------------------------------ helpers
export function plain(doc) {
  if (!doc) return doc;
  const o = JSON.parse(JSON.stringify(typeof doc.toObject === 'function' ? doc.toObject() : doc));
  if (o._id) { o.id = o._id; delete o._id; }
  delete o.__v;
  return o;
}

export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base) || 'item';
  let slug = root;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${root}-${++n}`;
  return slug;
}

const HISTORY_LIMIT = 60;

export async function snapshot(resource, docId, data, action, user, label) {
  await Revision.create({
    resource, docId: String(docId), data, action, label: label || action,
    title: String(data?.[RESOURCES[resource]?.titleField] || data?.title || SETTINGS_GROUPS[docId]?.label || docId).slice(0, 120),
    by: user?.id, byName: user?.name || 'System',
  });
  const old = await Revision.find({ resource, docId: String(docId) }).sort({ at: -1 }).skip(HISTORY_LIMIT).select('_id').lean();
  if (old.length) await Revision.deleteMany({ _id: { $in: old.map((o) => o._id) } });
}

async function ensureBaseline(resource, docId, current) {
  if (!(await Revision.exists({ resource, docId: String(docId) }))) {
    await Revision.create({ resource, docId: String(docId), data: current, action: 'baseline', label: 'Original version', title: String(current?.[RESOURCES[resource]?.titleField] || current?.title || SETTINGS_GROUPS[docId]?.label || docId).slice(0, 120), byName: 'System', at: new Date(0) });
  }
}

export function diffFields(fields, before = {}, after = {}) {
  const out = [];
  const norm = (v) => (v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  for (const f of fields) {
    if (f.type === 'manage' || f.type === 'secret') continue;
    const b = before[f.name];
    const a = after[f.name];
    if (!(f.name in after)) continue;
    // dates: compare by day
    const nb = f.type?.startsWith('date') ? norm(b).slice(0, 10) : norm(b);
    const na = f.type?.startsWith('date') ? norm(a).slice(0, 10) : norm(a);
    if (nb !== na) out.push({ name: f.name, label: f.label, type: f.type, before: b ?? '', after: a ?? '' });
  }
  return out;
}

// ------------------------------------------------------------------ generic resources
export async function applyChange({ resource, action, id, data, user, ip }) {
  const cfg = RESOURCES[resource];
  const Model = MODELS[resource];
  if (!cfg || !Model) throw new HttpError(404, 'Unknown content type.');

  if (action === 'create') {
    const clean = validateOrThrow(cfg.fields, { ...(cfg.defaults || {}), ...(data || {}) });
    if (cfg.slugFrom) clean.slug = await uniqueSlug(Model, clean[cfg.slugFrom]);
    if (cfg.orderable && (data?.order === undefined || data?.order === null || data?.order === '')) {
      const last = await Model.findOne().sort({ order: -1 }).select('order').lean();
      clean.order = (last?.order ?? -1) + 1;
    }
    if (cfg.defaults?.placement) clean.placement = cfg.defaults.placement;
    const doc = await Model.create({ ...clean, updatedBy: user.id });
    const p = plain(doc);
    await snapshot(resource, p.id, p, 'create', user, 'Created');
    await logActivity({ user, action: 'create', resource, docId: p.id, summary: `Created ${cfg.label}: ${p[cfg.titleField] || ''}`, ip });
    return p;
  }

  if (!isOid(id)) throw new HttpError(400, 'Invalid id.');
  const doc = await Model.findById(id);
  if (!doc) throw new HttpError(404, `${cfg.label} not found.`);
  const current = plain(doc);

  if (action === 'update') {
    const clean = validateOrThrow(cfg.fields, { ...current, ...(data || {}) });
    await ensureBaseline(resource, id, current);
    if (cfg.slugFrom && !doc.slug) clean.slug = await uniqueSlug(Model, clean[cfg.slugFrom], id);
    doc.set({ ...clean, updatedBy: user.id });
    await doc.save();
    const p = plain(doc);
    await snapshot(resource, id, p, 'update', user, 'Edited');
    await logActivity({ user, action: 'update', resource, docId: id, summary: `Edited ${cfg.label}: ${p[cfg.titleField] || ''}`, ip });
    if (resource === 'tenders' && p.outcome && p.outcome !== current.outcome) {
      await logActivity({ user, action: 'update', resource, docId: id, summary: `Recorded tender result (${p.outcome}): ${p.title || ''}`, ip });
      const { notifyTenderResult } = await import('./tenderNotify.js');
      await notifyTenderResult(p);
    }
    return p;
  }

  if (action === 'delete') {
    await ensureBaseline(resource, id, current);
    await snapshot(resource, id, current, 'delete', user, 'Deleted');
    if (resource === 'albums') {
      const imgs = await GalleryImage.find({ album: id }).lean();
      await GalleryImage.deleteMany({ album: id });
      for (const im of imgs) if (im.type === 'image') await removeFile(im.url);
      await removeFile(current.cover);
    }
    await doc.deleteOne();
    await logActivity({ user, action: 'delete', resource, docId: id, summary: `Deleted ${cfg.label}: ${current[cfg.titleField] || ''}`, ip });
    return { deleted: true };
  }
  throw new HttpError(400, 'Unsupported action.');
}

export async function applyReorder({ resource, ids, user, ip }) {
  const cfg = RESOURCES[resource];
  const Model = MODELS[resource];
  if (!cfg?.orderable) throw new HttpError(400, 'This list cannot be reordered.');
  const clean = (Array.isArray(ids) ? ids : []).filter(isOid).slice(0, 500);
  if (!clean.length) throw new HttpError(400, 'Nothing to reorder.');
  await Model.bulkWrite(clean.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } })));
  await logActivity({ user, action: 'reorder', resource, summary: `Reordered ${cfg.plural}`, ip });
  return { ok: true };
}

// Direct apply for users who can publish, otherwise queue a ChangeRequest.
export async function proposeOrApply({ resource, action, id, data, ids, user, ip }) {
  const cfg = RESOURCES[resource];
  if (!cfg) throw new HttpError(404, 'Unknown content type.');
  if (!can(user, cfg.module)) throw new HttpError(403, 'You do not have permission to do this.');

  const run = () => (action === 'reorder' ? applyReorder({ resource, ids, user, ip }) : applyChange({ resource, action, id, data, user, ip }));
  if (can(user, 'publish') || !cfg.workflow) return { applied: true, doc: await run() };

  // ---- approval workflow: validate now so the editor sees errors immediately, apply later
  const Model = MODELS[resource];
  let title = data?.[cfg.titleField] || '';
  if (action === 'create') validateOrThrow(cfg.fields, { ...(cfg.defaults || {}), ...(data || {}) });
  if (action === 'update' || action === 'delete') {
    if (!isOid(id)) throw new HttpError(400, 'Invalid id.');
    const cur = await Model.findById(id).lean();
    if (!cur) throw new HttpError(404, `${cfg.label} not found.`);
    title = title || cur[cfg.titleField];
    if (action === 'update') validateOrThrow(cfg.fields, { ...plain(cur), ...(data || {}) });
  }
  const verb = { create: 'add', update: 'edit', delete: 'delete', reorder: 'reorder' }[action];
  const req = await ChangeRequest.create({
    resource, docId: id, action, summary: `${user.name} wants to ${verb} ${cfg.label.toLowerCase()}${title ? `: “${excerpt(title, 80)}”` : ''}`,
    data: action === 'reorder' ? { ids } : data, requestedBy: user.id, requestedByName: user.name,
  });
  await logActivity({ user, action: 'submit', resource, docId: id, summary: req.summary, ip });
  return { pending: true, requestId: String(req._id) };
}

export async function reviewChange({ requestId, decision, note, user, ip }) {
  if (!can(user, 'approve')) throw new HttpError(403, 'You cannot approve changes.');
  const cr = await ChangeRequest.findById(requestId);
  if (!cr) throw new HttpError(404, 'Request not found.');
  if (cr.status !== 'pending') throw new HttpError(409, `This request was already ${cr.status}.`);
  const requester = { id: String(cr.requestedBy), name: cr.requestedByName };

  if (decision === 'approve') {
    if (cr.action === 'publish-page') {
      await publishPageSnapshot(cr.docId, cr.data, user, { label: `Approved (requested by ${cr.requestedByName})`, ip });
    } else if (cr.action === 'publish-photos') {
      const ids = (cr.data?.imageIds || []).filter(isOid);
      await GalleryImage.updateMany({ _id: { $in: ids } }, { $set: { pending: false } });
      const album = await GalleryAlbum.findById(cr.data?.albumId);
      if (album && !album.cover) {
        const first = await GalleryImage.findOne({ _id: { $in: ids }, type: 'image' }).sort({ order: 1 });
        if (first) { album.cover = first.thumb || first.url; await album.save(); }
      }
    } else if (cr.action === 'reorder') {
      await applyReorder({ resource: cr.resource, ids: cr.data?.ids, user, ip });
    } else {
      // A request whose target was deleted meanwhile fails cleanly with 404 and stays pending for review.
      await applyChange({ resource: cr.resource, action: cr.action, id: cr.docId, data: cr.data, user: requester, ip });
    }
    cr.status = 'approved';
  } else {
    cr.status = 'rejected';
    if (cr.action === 'publish-photos') {
      const imgs = await GalleryImage.find({ _id: { $in: (cr.data?.imageIds || []).filter(isOid) }, pending: true });
      for (const im of imgs) { if (im.type === 'image') await removeFile(im.url); await im.deleteOne(); }
    }
    if (cr.action === 'publish-page') {
      await Page.updateOne({ slug: cr.docId }, { $set: { 'draft.lastRejection': note || 'Changes were not approved.' }, $unset: { 'draft.pendingRequest': '' } });
    }
  }
  cr.reviewedBy = user.id;
  cr.reviewedByName = user.name;
  cr.reviewNote = String(note || '').slice(0, 500);
  cr.reviewedAt = new Date();
  await cr.save();
  await logActivity({ user, action: decision === 'approve' ? 'approve' : 'reject', resource: cr.resource, docId: cr.docId, summary: `${decision === 'approve' ? 'Approved' : 'Rejected'}: ${cr.summary}`, ip });
  return plain(cr);
}

// ------------------------------------------------------------------ pages / builder
export async function getPage(slug) {
  const page = await Page.findOne({ slug });
  if (!page) throw new HttpError(404, 'Page not found.');
  return page;
}

export async function createPage({ title, slug }, user, ip) {
  const cleanTitle = String(title || '').trim().slice(0, 120);
  if (!cleanTitle) throw new ValidationError([{ path: 'title', message: 'Page title is required' }]);
  const base = slugify(slug || cleanTitle);
  const RESERVED = ['achievements', 'tenders', 'careers', 'alumni', 'student-council', 'admin', 'api', 'notices', 'gallery', 'events', 'news', 'teachers', 'staff', 'documents', 'toppers', 'search', 'contact', 'admission-enquiry', 'academic-calendar', 'chairman-message', 'principal-message', 'leadership', 'about', 'home', 'sitemap', 'robots'];
  if (!base || RESERVED.includes(base)) throw new ValidationError([{ path: 'slug', message: 'That address is reserved. Please choose another page address.' }]);
  if (await Page.exists({ slug: base })) throw new ValidationError([{ path: 'slug', message: 'A page with that address already exists.' }]);
  const heading = [{ id: 'sec_intro', type: 'heading', visible: true, content: { eyebrow: '', title: cleanTitle, subtitle: '' }, style: { bg: 'soft', align: 'center', paddingY: 'md', width: 'normal', customBg: '#ffffff' } }];
  const page = await Page.create({ slug: base, title: cleanTitle, sections: [], published: false, draft: { exists: true, sections: heading, title: cleanTitle, savedAt: new Date(), savedBy: user.id, savedByName: user.name }, updatedBy: user.id });
  await logActivity({ user, action: 'create', resource: 'pages', docId: base, summary: `Created page “${cleanTitle}”`, ip });
  return plain(page);
}

export async function savePageDraft(slug, input, user, ip) {
  const page = await getPage(slug);
  const sections = sanitizeSections(input.sections);
  const title = String(input.title ?? page.title).trim().slice(0, 120) || page.title;
  const seo = input.seo ? sanitizeSeo(input.seo) : (page.draft?.exists ? page.draft.seo : page.seo) || {};
  page.draft = {
    ...(page.draft?.toObject?.() || {}),
    exists: true, sections, title, seo, savedAt: new Date(), savedBy: user.id, savedByName: user.name,
  };
  page.markModified('draft');
  await page.save();
  await logActivity({ user, action: 'draft', resource: 'pages', docId: slug, summary: `Saved draft of “${page.title}”`, ip });
  return plain(page);
}

export async function discardDraft(slug, user, ip) {
  const page = await getPage(slug);
  if (!page.publishedAt && !page.sections.length) throw new HttpError(409, 'This page has never been published. Delete it from Pages instead.');
  page.draft = { exists: false };
  page.markModified('draft');
  await page.save();
  await logActivity({ user, action: 'discard', resource: 'pages', docId: slug, summary: `Discarded draft of “${page.title}”`, ip });
  return plain(page);
}

async function publishPageSnapshot(slug, snap, user, { label, ip } = {}) {
  const page = await getPage(slug);
  const sections = sanitizeSections(snap.sections || []);
  await ensureBaseline('pages', slug, { sections: page.sections, title: page.title, seo: page.seo?.toObject?.() || page.seo });
  page.sections = sections;
  page.title = String(snap.title || page.title).slice(0, 120);
  if (snap.seo) page.seo = sanitizeSeo(snap.seo);
  page.draft = { exists: false };
  page.markModified('draft');
  page.markModified('sections');
  page.publishedAt = new Date();
  if (!page.published && !page.system) page.published = true;
  page.updatedBy = user.id;
  await page.save();
  await snapshot('pages', slug, { sections, title: page.title, seo: page.seo?.toObject?.() || page.seo }, 'publish', user, label || 'Published');
  await logActivity({ user, action: 'publish', resource: 'pages', docId: slug, summary: `Published “${page.title}”`, ip });
  return plain(page);
}

export async function publishPage(slug, user, ip) {
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can publish. Use “Submit for approval”.');
  const page = await getPage(slug);
  if (!page.draft?.exists) throw new HttpError(409, 'There are no unpublished changes.');
  const snap = { sections: page.draft.sections, title: page.draft.title, seo: page.draft.seo };
  return publishPageSnapshot(slug, snap, user, { label: 'Published', ip });
}

export async function submitPage(slug, user, ip) {
  const page = await getPage(slug);
  if (!page.draft?.exists) throw new HttpError(409, 'Save your changes as a draft first.');
  if (page.draft.pendingRequest) {
    const open = await ChangeRequest.findOne({ _id: page.draft.pendingRequest, status: 'pending' });
    if (open) { open.status = 'rejected'; open.reviewNote = 'Superseded by a newer submission.'; open.reviewedAt = new Date(); await open.save(); }
  }
  const cr = await ChangeRequest.create({
    resource: 'pages', docId: slug, action: 'publish-page',
    data: { sections: page.draft.sections, title: page.draft.title, seo: page.draft.seo },
    summary: `${user.name} submitted changes to the page “${page.draft.title || page.title}” for publishing`,
    requestedBy: user.id, requestedByName: user.name,
  });
  page.draft.pendingRequest = cr._id;
  page.draft.lastRejection = undefined;
  page.markModified('draft');
  await page.save();
  await logActivity({ user, action: 'submit', resource: 'pages', docId: slug, summary: cr.summary, ip });
  return { requestId: String(cr._id) };
}

// ------------------------------------------------------------------ version history
export async function restoreRevision(revisionId, user, ip) {
  if (!can(user, 'versions')) throw new HttpError(403, 'You cannot restore versions.');
  const rev = await Revision.findById(revisionId).lean();
  if (!rev) throw new HttpError(404, 'Version not found.');
  const { resource, docId, data } = rev;

  if (resource === 'pages') {
    // Restoring a page version loads it into the draft so it can be reviewed, then published or submitted.
    await savePageDraft(docId, { sections: data.sections || [], title: data.title, seo: data.seo }, user, ip);
    return { restoredTo: 'draft', message: 'Version loaded as a draft. Review it in the editor, then publish.' };
  }

  if (resource === 'settings') {
    await saveSettingsGroup(docId, data, user, ip, 'Restored an earlier version');
    return { restoredTo: 'live', message: 'Settings restored.' };
  }

  const cfg = RESOURCES[resource];
  const Model = MODELS[resource];
  if (!cfg) throw new HttpError(400, 'This version cannot be restored.');
  const exists = await Model.exists({ _id: docId });
  if (exists) {
    const out = await proposeOrApply({ resource, action: 'update', id: docId, data, user, ip });
    return out.pending ? { restoredTo: 'pending', message: 'Restore submitted for approval.' } : { restoredTo: 'live', message: 'Version restored.' };
  }
  // The record was deleted — bring it back with the same id (administrators only).
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can restore a deleted item.');
  const clean = validateOrThrow(cfg.fields, data);
  if (cfg.slugFrom && data.slug) clean.slug = await uniqueSlug(Model, data.slug);
  const doc = await Model.create({ _id: docId, ...clean, updatedBy: user.id });
  await snapshot(resource, docId, plain(doc), 'restore', user, 'Restored deleted item');
  await logActivity({ user, action: 'restore', resource, docId, summary: `Restored deleted ${cfg.label}`, ip });
  return { restoredTo: 'live', message: 'Deleted item restored.' };
}

// ------------------------------------------------------------------ settings documents
export const SETTINGS_DEFAULTS = {
  general: { schoolName: 'Your School Name', shortName: '', tagline: '', logo: '', favicon: '', affiliation: '', established: '', academicYear: '', sessionStartMonth: '4', sessionFilter: true, alumniRoles: DEFAULT_ALUMNI_ROLES, admissionOpen: false, admissionNotice: '', cookieEnabled: true, cookieText: 'We use essential cookies to make this site work. By continuing you agree to our Privacy Policy.', whatsappEnabled: true },
  contact: { address: '', email: '', phone: '', phone2: '', whatsapp: '', officeHours: '', mapEmbed: '', mapLink: '' },
  social: { facebook: '', instagram: '', youtube: '', twitter: '', linkedin: '' },
  nav: { items: [] },
  theme: { preset: 'blue-green', primary: '#14397a', accent: '#12b76a', headingFont: 'georgia', bodyFont: 'system', radius: 'rounded', heroStyle: 'classic', heroLook: 'clear', heroFrame: 'standard', headerStyle: 'classic', headerSticky: true, headerTopBar: true, headerSearch: true, headerCta: true, headerCtaText: 'Apply Now', headerCtaLink: '/admission-enquiry' },
  footer: { about: '', columns: [], copyright: '' },
};

export async function loadSettingsGroup(group) {
  const g = SETTINGS_GROUPS[group];
  if (!g) throw new HttpError(404, 'Unknown settings group.');
  if (g.doc === 'settings') {
    const doc = await WebsiteSettings.findOne({ key: 'main' }).lean();
    const val = doc?.[group];
    const base = SETTINGS_DEFAULTS[group];
    if (group === 'general') {
      return { ...base, ...(val ? JSON.parse(JSON.stringify(val)) : {}) };
    }
    return { ...base, ...(val ? JSON.parse(JSON.stringify(val)) : {}) };
  }
  if (g.doc === 'seo') {
    const d = (await SEOSettings.findOne({ key: 'main' }).lean()) || {};
    return { titleTemplate: '%s', defaultTitle: '', defaultDescription: '', keywords: '', ogImage: '', googleVerification: '', robotsIndex: true, overrides: [], ...JSON.parse(JSON.stringify(d)), _id: undefined };
  }
  const d = (await FacebookSettings.findOne({ key: 'main' }).select('+accessTokenEnc').lean()) || {};
  return {
    enabled: !!d.enabled, pageId: d.pageId || '', pageUrl: d.pageUrl || '', postLimit: d.postLimit || 6,
    accessToken: '', hasToken: !!d.accessTokenEnc, lastStatus: d.lastStatus || 'not_configured', lastError: d.lastError || '',
    lastFetchedAt: d.lastFetchedAt || null,
  };
}

export async function saveSettingsGroup(group, input, user, ip, label) {
  const g = SETTINGS_GROUPS[group];
  if (!g) throw new HttpError(404, 'Unknown settings group.');
  if (!can(user, g.module)) throw new HttpError(403, 'You do not have permission to do this.');
  const clean = validateOrThrow(g.fields.filter((f) => f.type !== 'secret'), input);

  const before = await loadSettingsGroup(group);
  await ensureBaseline('settings', group, before);

  if (g.doc === 'settings') {
    const $set = { updatedBy: user.id };
    if (group === 'nav') $set.nav = { items: clean.items || [] };
    else if (group === 'footer') $set.footer = clean;
    else $set[group] = clean;
    await WebsiteSettings.updateOne({ key: 'main' }, { $set }, { upsert: true });
  } else if (g.doc === 'seo') {
    await SEOSettings.updateOne({ key: 'main' }, { $set: clean }, { upsert: true });
  } else {
    const $set = { enabled: clean.enabled, pageId: clean.pageId, pageUrl: clean.pageUrl, postLimit: clean.postLimit || 6 };
    const token = typeof input.accessToken === 'string' ? input.accessToken.trim() : '';
    if (token) { $set.accessTokenEnc = encrypt(token); $set.lastStatus = 'untested'; $set.lastError = ''; $set.cache = []; }
    await FacebookSettings.updateOne({ key: 'main' }, { $set }, { upsert: true });
  }
  await snapshot('settings', group, clean, 'update', user, label || 'Updated');
  await logActivity({ user, action: 'update', resource: 'settings', docId: group, summary: `Updated ${g.label}`, ip });
  return loadSettingsGroup(group);
}
