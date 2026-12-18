import { route, readJson, HttpError } from '@/lib/api.js';
import { Page } from '@/models/index.js';
import { getPage, savePageDraft, plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ params }) => ({ page: plain(await getPage(params.slug)) }), { auth: 'pages' });

// Save the working draft (never touches the live page)
export const PUT = route(async ({ req, params, user, ip }) => {
  const body = await readJson(req, 3_000_000);
  return { page: await savePageDraft(params.slug, body, user, ip) };
}, { auth: 'pages' });

// Show / hide an entire page (administrators)
export const PATCH = route(async ({ req, params, user, ip }) => {
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can show or hide a page.');
  const { published } = await readJson(req, 1000);
  const page = await getPage(params.slug);
  if (page.slug === 'home') throw new HttpError(409, 'The homepage cannot be hidden.');
  page.published = !!published;
  await page.save();
  await logActivity({ user, action: 'update', resource: 'pages', docId: page.slug, summary: `${page.published ? 'Showed' : 'Hid'} page “${page.title}”`, ip });
  return { page: plain(page) };
}, { auth: 'pages' });

export const DELETE = route(async ({ params, user, ip }) => {
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can delete a page.');
  const page = await getPage(params.slug);
  if (page.system) throw new HttpError(409, 'System pages cannot be deleted. You can hide them instead.');
  await Page.deleteOne({ _id: page._id });
  await logActivity({ user, action: 'delete', resource: 'pages', docId: page.slug, summary: `Deleted page “${page.title}”`, ip });
  return { deleted: true };
}, { auth: 'pages' });
