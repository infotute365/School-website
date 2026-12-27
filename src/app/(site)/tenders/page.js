import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Tender } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { today, pageParams, escapeRegex, getSessionRange } from '@/lib/site.js';
import { Container, PageHero, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { TenderBadge, ClosingCell } from '@/components/site/TenderBits.jsx';
import { TenderSubscribe } from '@/components/site/TenderForms.jsx';
import { TENDER_CATEGORIES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn, fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Tenders', description: 'Open and past tenders, corrigenda and award notices.', path: '/tenders' });

const TABS = [['open', 'Open'], ['upcoming', 'Upcoming'], ['closed', 'Closed'], ['awarded', 'Awarded'], ['all', 'All']];

function viewFilter(view, now) {
  switch (view) {
    case 'open': return { outcome: '', closingDate: { $gte: now }, publishDate: { $lte: now } };
    case 'upcoming': return { outcome: '', publishDate: { $gt: now } };
    case 'closed': return { $or: [{ outcome: 'cancelled' }, { outcome: '', closingDate: { $lt: now } }] };
    case 'awarded': return { outcome: 'awarded' };
    default: return {};
  }
}

export default async function Tenders({ searchParams }) {
  await connectDB();
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const cat = TENDER_CATEGORIES.includes(searchParams.category) ? searchParams.category : '';
  const view = TABS.some(([v]) => v === searchParams.view) ? searchParams.view : 'open';
  const { page, size, skip } = pageParams(searchParams, 15);
  const now = new Date();
  const sess = await getSessionRange();
  const and = [{ published: true }, viewFilter(view, now)];
  // Open and upcoming tenders always show; past ones follow the current academic session.
  if (sess && !['open', 'upcoming'].includes(view)) and.push({ $or: [{ publishDate: { $gte: sess.start, $lte: sess.end } }, { outcome: '', closingDate: { $gte: now } }] });
  if (cat) and.push({ category: cat });
  if (q) { const re = { $regex: escapeRegex(q), $options: 'i' }; and.push({ $or: [{ title: re }, { tenderNo: re }, { description: re }] }); }
  const f = { $and: and };
  const [rows, total] = await Promise.all([Tender.find(f).select('-description').sort(view === 'open' ? { closingDate: 1 } : { publishDate: -1 }).skip(skip).limit(size).lean(), Tender.countDocuments(f)]);
  const items = rows.map(plain);
  const tab = (v, l) => <Link key={v} href={`/tenders?${new URLSearchParams({ ...(q && { q }), ...(cat && { category: cat }), view: v })}`} className={cn('btn btn-sm', view === v ? 'btn-primary' : 'btn-outline')}>{l}</Link>;
  return (
    <>
      <PageHero title="Tenders" subtitle="Invitations for tenders and quotations, corrigenda and results." crumbs={[{ label: 'Tenders' }]} />
      <Container className="py-12">
        {searchParams.unsubscribed && <p className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900" role="status">You have been unsubscribed from tender alerts.</p>}
        <form className="mb-6 grid gap-3 md:grid-cols-[1fr_220px_auto]" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search by title or tender number…" className="input" aria-label="Search tenders" />
          <select name="category" defaultValue={cat} className="input" aria-label="Category"><option value="">All categories</option>{TENDER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <input type="hidden" name="view" value={view} />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="mb-5 flex flex-wrap items-center gap-2">{TABS.map(([v, l]) => tab(v, l))}<span className="ml-auto"><AddRecord resource="tenders" label="Add tender" /></span></div>
        {!items.length ? <EmptyState title="No tenders in this list" text="Try another tab or clear the search." /> : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-navy-800 text-xs uppercase tracking-wide text-white"><tr><th className="px-4 py-3">Tender no.</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Published</th><th className="px-4 py-3">Closing</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Documents</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((t) => (
                  <tr key={t.id} className="relative align-top hover:bg-navy-50/50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{t.tenderNo || '—'}</td>
                    <td className="px-4 py-3"><Link href={`/tenders/${t.slug}`} className="font-semibold text-navy-900 hover:text-gold-700 hover:underline">{t.title}</Link><span className="block text-xs text-slate-500">{t.category}</span></td>
                    <td className="whitespace-nowrap px-4 py-3">{fmtDate(t.publishDate)}</td>
                    <td className="px-4 py-3"><ClosingCell t={t} /></td>
                    <td className="px-4 py-3"><TenderBadge t={t} />{(t.corrigenda || []).length > 0 && <span className="mt-1 block text-[10px] font-bold uppercase text-amber-700">Corrigendum</span>}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">{[...(t.documents || []).slice(0, 3).map((d) => [d.title, d.file]), ...(t.awardNotice ? [['Award notice', t.awardNotice]] : [])].map(([n, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-navy-800 hover:border-gold-400">⬇ {n}</a>)}</span>
                      <EditRecord resource="tenders" id={t.id} className="right-2 top-2" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/tenders" params={{ q, category: cat, view }} />
        <section className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="font-display text-xl font-bold text-navy-900">Get an email when a new tender is published</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600">Suppliers and contractors can subscribe. You can unsubscribe from any email.</p>
          <TenderSubscribe />
        </section>
      </Container>
    </>
  );
}
