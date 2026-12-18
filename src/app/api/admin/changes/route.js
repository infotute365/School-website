import { route } from '@/lib/api.js';
import { ChangeRequest } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';

export const dynamic = 'force-dynamic';

// Reviewers see every request; everyone else sees only their own (so editors can follow up on theirs).
export const GET = route(async ({ req, user }) => {
  const status = req.nextUrl.searchParams.get('status');
  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(status)) filter.status = status;
  if (!can(user, 'approve')) filter.requestedBy = user.id;
  const rows = await ChangeRequest.find(filter).select('-data').sort({ createdAt: -1 }).limit(150).lean();
  const pending = await ChangeRequest.countDocuments({ status: 'pending', ...(can(user, 'approve') ? {} : { requestedBy: user.id }) });
  return { items: rows.map((r) => plain(r)), pending, canReview: can(user, 'approve') };
}, { auth: 'user' });
