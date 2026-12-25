import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { News } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { pageParams, getSessionRange } from '@/lib/site.js';
import { inSession } from '@/lib/session.js';
import { Container, PageHero, Img, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate, excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'News & Activities', description: 'The latest news and stories from our school.', path: '/news' });

export default async function NewsList({ searchParams }) {
  await connectDB();
  const { page, size, skip } = pageParams(searchParams, 9);
  const nf = { published: true, ...inSession(await getSessionRange(), 'date') };
  const [rows, total] = await Promise.all([News.find(nf).select('-content').sort({ date: -1 }).skip(skip).limit(size).lean(), News.countDocuments(nf)]);
  const items = rows.map(plain);
  return (
    <>
      <PageHero title="News & Activities" crumbs={[{ label: 'News' }]} />
      <Container className="py-12">
        <div className="mb-6 flex justify-end"><AddRecord resource="news" label="Add news story" /></div>
        {!items.length ? <EmptyState title="No news yet" /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((n) => (
              <div key={n.id} className="relative">
                <EditRecord resource="news" id={n.id} className="z-30" />
                <Link href={`/news/${n.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden">
                  <div className="aspect-[16/10] overflow-hidden bg-gradient-to-br from-gold-200 to-gold-400">{n.image && <Img src={n.image} thumb alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}</div>
                  <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wider text-gold-600">{fmtDate(n.date)}</p><h2 className="mt-1 font-display text-lg font-bold text-navy-900">{n.title}</h2><p className="mt-2 text-sm text-slate-600">{excerpt(n.summary, 150)}</p></div>
                </Link>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/news" />
      </Container>
    </>
  );
}
