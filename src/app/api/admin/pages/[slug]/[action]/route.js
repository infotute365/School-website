import { route, HttpError } from '@/lib/api.js';
import { publishPage, submitPage, discardDraft } from '@/lib/content.js';

export const dynamic = 'force-dynamic';

// POST /api/admin/pages/:slug/publish | submit | discard
export const POST = route(async ({ params, user, ip }) => {
  switch (params.action) {
    case 'publish': return { page: await publishPage(params.slug, user, ip) };
    case 'submit': return { ...(await submitPage(params.slug, user, ip)), pending: true };
    case 'discard': return { page: await discardDraft(params.slug, user, ip) };
    default: throw new HttpError(404, 'Unknown action.');
  }
}, { auth: 'pages' });
