import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Event } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { today, pageParams, getSessionRange } from '@/lib/site.js';
import { overlapsSession } from '@/lib/session.js';
import { Container, PageHero, Pagination, EmptyState } from '@/components/ui.jsx';
import { EventCard } from '@/components/sections/Sections.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { EVENT_CATEGORIES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Events & Activities', description: 'Upcoming and past events, functions and activities at the school.', path: '/events' });

export default async function Events({ searchParams }) {
  await connectDB();
  const when = searchParams.when === 'past' ? 'past' : 'upcoming';
  const cat = String(searchParams.category || '');
  const { page, size, skip } = pageParams(searchParams, 9);
  const now = today();
  const sess = overlapsSession(await getSessionRange(), 'date', 'endDate');
  const f = { published: true, ...(cat && { category: cat }) };
  const and = [...(sess.$and || [])];
  if (when === 'upcoming') and.push({ $or: [{ date: { $gte: now } }, { endDate: { $gte: now } }] });
  else { f.date = { $lt: now }; and.push({ $or: [{ endDate: null }, { endDate: { $exists: false } }, { endDate: { $lt: now } }] }); }
  if (and.length) f.$and = and;
  const [rows, total] = await Promise.all([Event.find(f).select('-description -photos').sort({ date: when === 'upcoming' ? 1 : -1 }).skip(skip).limit(size).lean(), Event.countDocuments(f)]);
  const items = rows.map(plain);
  const href = (w, c) => `/events?${new URLSearchParams({ when: w, ...(c && { category: c }) })}`;
  return (
    <>
      <PageHero title="Events & Activities" subtitle="What’s happening on campus." crumbs={[{ label: 'Events' }]} />
      <Container className="py-12">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link href={href('upcoming', cat)} className={cn('btn btn-sm', when === 'upcoming' ? 'btn-primary' : 'btn-outline')}>Upcoming</Link>
          <Link href={href('past', cat)} className={cn('btn btn-sm', when === 'past' ? 'btn-primary' : 'btn-outline')}>Past events</Link>
          <Link href="/academic-calendar" className="btn btn-outline btn-sm">Academic calendar</Link>
          <span className="ml-auto"><AddRecord resource="events" /></span>
        </div>
        <div className="mb-8 flex flex-wrap gap-2 text-xs">
          <Link href={href(when, '')} className={cn('rounded-full border px-3 py-1', !cat ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 text-slate-600 hover:border-navy-500')}>All categories</Link>
          {EVENT_CATEGORIES.map(([v, l]) => <Link key={v} href={href(when, v)} className={cn('rounded-full border px-3 py-1', cat === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 text-slate-600 hover:border-navy-500')}>{l}</Link>)}
        </div>
        {!items.length ? <EmptyState title={`No ${when} events`} text="Check back soon or browse the other tab." /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((e) => <div key={e.id} className="relative"><EditRecord resource="events" id={e.id} className="right-3 top-3 z-30" /><EventCard e={e} /></div>)}</div>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/events" params={{ when, category: cat }} />
      </Container>
    </>
  );
}
