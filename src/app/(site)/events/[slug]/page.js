import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Event } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Img, Badge, RichText } from '@/components/ui.jsx';
import { GalleryGrid } from '@/components/site/GalleryGrid.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate, excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const e = await Event.findOne({ slug, published: true }).lean();
  return e ? plain(e) : null;
}

export async function generateMetadata({ params }) {
  const e = await load(params.slug);
  if (!e) return { title: 'Event not found' };
  return buildMetadata({ title: e.title, description: excerpt(e.description, 160), image: e.banner, path: `/events/${e.slug}` });
}

export default async function EventPage({ params }) {
  const e = await load(params.slug);
  if (!e) notFound();
  const multi = e.endDate && fmtDate(e.endDate) !== fmtDate(e.date);
  return (
    <>
      <PageHero title={e.title} eyebrow={e.category} crumbs={[{ label: 'Events', href: '/events' }, { label: e.title }]} />
      <Container className="relative py-12">
        <EditRecord resource="events" id={e.id} className="right-4 top-0" />
        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <div>
            {e.banner && <Img own src={e.banner} alt="" className="mb-8 aspect-[16/8] w-full rounded-2xl object-cover shadow-lift" />}
            <RichText html={e.description} />
            {e.photos?.length > 0 && (<section className="mt-12"><h2 className="mb-4 font-display text-2xl font-bold text-navy-900">Event photographs</h2><GalleryGrid items={e.photos.map((url) => ({ url }))} columns={3} /></section>)}
          </div>
          <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <Badge tone="gold">{e.category}</Badge>
            <dl className="mt-4 space-y-3">
              <div><dt className="text-xs font-bold uppercase tracking-wider text-gold-600">Date</dt><dd>{fmtDate(e.date)}{multi ? ` – ${fmtDate(e.endDate)}` : ''}</dd></div>
              {e.time && <div><dt className="text-xs font-bold uppercase tracking-wider text-gold-600">Time</dt><dd>{e.time}</dd></div>}
              {e.location && <div><dt className="text-xs font-bold uppercase tracking-wider text-gold-600">Location</dt><dd>{e.location}</dd></div>}
            </dl>
          </aside>
        </div>
        <p className="mt-10"><Link href="/events" className="link">← All events</Link></p>
      </Container>
    </>
  );
}
