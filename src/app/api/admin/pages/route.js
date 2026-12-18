import { route, readJson } from '@/lib/api.js';
import { Page } from '@/models/index.js';
import { createPage, plain } from '@/lib/content.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const rows = await Page.find().select('slug title published system publishedAt updatedAt draft.exists draft.savedAt draft.savedByName draft.pendingRequest').sort({ system: -1, title: 1 }).lean();
  return { items: rows.map((r) => plain(r)) };
}, { auth: 'pages' });

export const POST = route(async ({ req, user, ip }) => {
  const body = await readJson(req, 10_000);
  return { page: await createPage(body, user, ip) };
}, { auth: 'pages' });
