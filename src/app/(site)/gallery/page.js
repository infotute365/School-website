import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { GalleryAlbum, GalleryImage } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { pageParams, getSessionRange, albumSession } from '@/lib/site.js';
import { Container, PageHero, Img, Badge, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { GALLERY_CATEGORIES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn, fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Photo & Video Gallery', description: 'Photographs and videos from school events, activities and campus life.', path: '/gallery' });

export default async function Gallery({ searchParams }) {
  await connectDB();
  const cat = String(searchParams.category || '');
  const { page, size, skip } = pageParams(searchParams, 12);
  const f = { published: true, ...albumSession(await getSessionRange()), ...(cat && { category: cat }) };
  const [rows, total] = await Promise.all([GalleryAlbum.find(f).sort({ eventDate: -1, createdAt: -1 }).skip(skip).limit(size).lean(), GalleryAlbum.countDocuments(f)]);
  const ids = rows.map((r) => r._id);
  const counts = Object.fromEntries((await GalleryImage.aggregate([{ $match: { album: { $in: ids }, pending: { $ne: true } } }, { $group: { _id: '$album', n: { $sum: 1 } } }])).map((c) => [String(c._id), c.n]));
  const firsts = Object.fromEntries((await GalleryImage.aggregate([{ $match: { album: { $in: ids }, type: 'image', pending: { $ne: true } } }, { $sort: { order: 1 } }, { $group: { _id: '$album', thumb: { $first: '$thumb' }, url: { $first: '$url' } } }])).map((c) => [String(c._id), c.thumb || c.url]));
  const albums = rows.map((r) => ({ ...plain(r), count: counts[String(r._id)] || 0, preview: r.cover || firsts[String(r._id)] }));
  const pill = (v, l) => <Link key={v || 'all'} href={v ? `/gallery?category=${encodeURIComponent(v)}` : '/gallery'} className={cn('btn btn-sm', cat === v ? 'btn-primary' : 'btn-outline')}>{l}</Link>;
  return (
    <>
      <PageHero title="Gallery" subtitle="Moments from school life — events, activities and campus." crumbs={[{ label: 'Gallery' }]} />
      <Container className="py-12">
        <div className="mb-8 flex flex-wrap items-center gap-2">{pill('', 'All')}{GALLERY_CATEGORIES.map(([v, l]) => pill(v, l))}<span className="ml-auto"><AddRecord resource="albums" label="Add album" /></span></div>
        {!albums.length ? <EmptyState title="No albums yet" text="Photo albums will appear here once they are published." /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((a) => (
              <div key={a.id} className="relative">
                <EditRecord resource="albums" id={a.id} />
                <Link href={`/gallery/${a.slug}`} className="card card-hover group block overflow-hidden">
                  <div className="aspect-[4/3] overflow-hidden bg-gradient-to-br from-navy-700 to-navy-900">
                    {a.preview && <Img src={a.preview} thumb alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  </div>
                  <div className="p-5">
                    <Badge tone="gold">{a.category}</Badge>
                    <h2 className="mt-2 font-display text-lg font-bold text-navy-900">{a.title}</h2>
                    <p className="mt-1 text-sm text-slate-500">{a.count} item{a.count === 1 ? '' : 's'}{a.eventDate ? ` · ${fmtDate(a.eventDate)}` : ''}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/gallery" params={{ category: cat }} />
      </Container>
    </>
  );
}
