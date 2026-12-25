import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Notice } from '@/models/index.js';
import { plain, } from '@/lib/content.js';
import { today, pageParams, escapeRegex, getSessionRange } from '@/lib/site.js';
import { Container, PageHero, Badge, DateBadge, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { NOTICE_CATEGORIES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Notice Board', description: 'Latest circulars, notices and announcements from the school.', path: '/notices' });

export default async function Notices({ searchParams }) {
  await connectDB();
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const cat = String(searchParams.category || '');
  const view = ['expired', 'all'].includes(searchParams.view) ? searchParams.view : 'active';
  const { page, size, skip } = pageParams(searchParams, 12);
  const now = today();
  const sess = await getSessionRange();
  const f = { published: true, publishDate: { ...(sess && { $gte: sess.start }), $lte: new Date(Math.min(sess ? sess.end.getTime() : Infinity, now.getTime() + 86400000 - 1)) } };
  const and = [];
  if (view === 'active') and.push({ $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: now } }] });
  if (view === 'expired') f.expiryDate = { $lt: now };
  if (cat) f.category = cat;
  if (q) and.push({ $or: [{ title: { $regex: escapeRegex(q), $options: 'i' } }, { description: { $regex: escapeRegex(q), $options: 'i' } }] });
  if (and.length) f.$and = and;
  const sort = view === 'active' ? { pinned: -1, publishDate: -1 } : { publishDate: -1 };
  const [rows, total] = await Promise.all([Notice.find(f).select('-description').sort(sort).skip(skip).limit(size).lean(), Notice.countDocuments(f)]);
  const items = rows.map(plain);
  const tab = (v, l) => <Link key={v} href={`/notices?${new URLSearchParams({ ...(q && { q }), ...(cat && { category: cat }), view: v })}`} className={cn('btn btn-sm', view === v ? 'btn-primary' : 'btn-outline')}>{l}</Link>;
  return (
    <>
      <PageHero title="Notice Board" subtitle="Circulars, announcements and important updates." crumbs={[{ label: 'Notices' }]} />
      <Container className="py-12">
        <form className="mb-6 grid gap-3 md:grid-cols-[1fr_220px_auto]" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search notices…" className="input" aria-label="Search notices" />
          <select name="category" defaultValue={cat} className="input" aria-label="Category"><option value="">All categories</option>{NOTICE_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <input type="hidden" name="view" value={view} />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="mb-6 flex flex-wrap items-center gap-2">{tab('active', 'Current notices')}{tab('expired', 'Archive (expired)')}{tab('all', 'All')}<span className="ml-auto"><AddRecord resource="notices" /></span></div>
        {!items.length ? <EmptyState title="No notices found" text="Try a different search or category." /> : (
          <ul className="space-y-3">
            {items.map((n) => {
              const expired = n.expiryDate && new Date(n.expiryDate) < now;
              return (
                <li key={n.id} className="relative">
                  <EditRecord resource="notices" id={n.id} className="right-14" />
                  <Link href={`/notices/${n.slug}`} className={cn('card card-hover flex items-center gap-4 p-4 sm:p-5', n.important && 'border-red-200 bg-red-50/40', expired && 'opacity-75')}>
                    <DateBadge date={n.publishDate} tone={n.important ? 'gold' : 'navy'} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        {n.pinned && <span aria-label="Pinned">📌</span>}
                        {n.important && <Badge tone="red">Important</Badge>}
                        <Badge tone="navy">{n.category}</Badge>
                        {expired && <Badge tone="slate">Expired</Badge>}
                      </div>
                      <p className="font-semibold text-navy-900">{n.title}</p>
                    </div>
                    {n.attachment && <span className="hidden text-sm font-semibold text-navy-700 sm:inline">📄 PDF</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/notices" params={{ q, category: cat, view }} />
      </Container>
    </>
  );
}
