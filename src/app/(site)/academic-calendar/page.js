import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { CalendarEvent } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { today } from '@/lib/site.js';
import { Container, PageHero, Badge, EmptyState, TYPE_TONE, TYPE_LABEL } from '@/components/ui.jsx';
import { CalendarRow } from '@/components/sections/Sections.jsx';
import { AddRecord, EditRecord } from '@/components/editor/RecordButtons.jsx';
import { CALENDAR_TYPES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Academic Calendar', description: 'School holidays, examinations, parent-teacher meetings and activities for the academic year.', path: '/academic-calendar' });

const CHIP = { holiday: 'bg-red-100 text-red-800', exam: 'bg-orange-100 text-orange-800', ptm: 'bg-violet-100 text-violet-800', activity: 'bg-sky-100 text-sky-800', other: 'bg-slate-100 text-slate-700' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (d) => new Date(d).toISOString().slice(0, 10);

export default async function CalendarPage({ searchParams }) {
  await connectDB();
  const now = today();
  const m = /^(\d{4})-(\d{2})$/.exec(searchParams.month || '');
  const y = m ? Number(m[1]) : now.getUTCFullYear();
  const mo = m ? Math.min(11, Math.max(0, Number(m[2]) - 1)) : now.getUTCMonth();
  const type = CALENDAR_TYPES.some(([v]) => v === searchParams.type) ? searchParams.type : '';
  const first = new Date(Date.UTC(y, mo, 1));
  const last = new Date(Date.UTC(y, mo + 1, 0));
  const rows = (await CalendarEvent.find({ published: true, ...(type && { type }), startDate: { $lte: last }, $or: [{ endDate: { $gte: first } }, { endDate: null }, { endDate: { $exists: false } }] }).sort({ startDate: 1 }).lean())
    .map(plain).filter((e) => e.endDate ? true : new Date(e.startDate) >= first);
  const startPad = first.getUTCDay();
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: last.getUTCDate() }, (_, i) => new Date(Date.UTC(y, mo, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const on = (d) => rows.filter((e) => iso(e.startDate) <= iso(d) && iso(e.endDate || e.startDate) >= iso(d));
  const link = (yy, mm, t = type) => `/academic-calendar?${new URLSearchParams({ month: `${yy}-${String(mm + 1).padStart(2, '0')}`, ...(t && { type: t }) })}`;
  const prev = mo === 0 ? [y - 1, 11] : [y, mo - 1];
  const next = mo === 11 ? [y + 1, 0] : [y, mo + 1];
  return (
    <>
      <PageHero title="Academic Calendar" subtitle="Holidays, examinations, parent-teacher meetings and school activities." crumbs={[{ label: 'Academic calendar' }]} />
      <Container className="py-12">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Link href={link(y, mo, '')} className={cn('btn btn-sm', !type ? 'btn-primary' : 'btn-outline')}>All</Link>
          {CALENDAR_TYPES.map(([v, l]) => <Link key={v} href={link(y, mo, v)} className={cn('btn btn-sm', type === v ? 'btn-primary' : 'btn-outline')}>{l}</Link>)}
          <span className="ml-auto flex items-center gap-2"><a href="/api/calendar/ics" className="btn btn-outline btn-sm">⬇ Add to my calendar (.ics)</a><AddRecord resource="calendar" label="Add entry" /></span>
        </div>
        <div className="mb-4 flex items-center justify-between">
          <Link href={link(prev[0], prev[1])} className="btn btn-outline btn-sm" aria-label="Previous month">← {MONTHS[prev[1]]}</Link>
          <h2 className="font-display text-2xl font-bold text-navy-900">{MONTHS[mo]} {y}</h2>
          <Link href={link(next[0], next[1])} className="btn btn-outline btn-sm" aria-label="Next month">{MONTHS[next[1]]} →</Link>
        </div>

        <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:block" role="grid" aria-label={`${MONTHS[mo]} ${y}`}>
          <div className="grid grid-cols-7 bg-navy-900 text-center text-xs font-bold uppercase tracking-wider text-white">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-2">{d}</div>)}</div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              const evs = d ? on(d) : [];
              const isToday = d && iso(d) === iso(now);
              return (
                <div key={i} className={cn('min-h-[104px] border-b border-r border-slate-100 p-1.5', !d && 'bg-slate-50', i % 7 === 0 && d && 'bg-red-50/40')}>
                  {d && <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold', isToday ? 'bg-gold-400 text-navy-950' : 'text-slate-600')}>{d.getUTCDate()}</span>}
                  <div className="mt-1 space-y-1">{evs.slice(0, 3).map((e) => <div key={e.id} title={e.title} className={cn('truncate rounded px-1.5 py-0.5 text-[11px] font-semibold', CHIP[e.type])}>{e.title}</div>)}{evs.length > 3 && <div className="text-[11px] text-slate-500">+{evs.length - 3} more</div>}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 text-xs">{CALENDAR_TYPES.map(([v, l]) => <span key={v} className="flex items-center gap-1.5"><span className={cn('h-3 w-3 rounded', CHIP[v])} />{l}</span>)}</div>

        <h3 className="mb-3 mt-10 font-display text-xl font-bold text-navy-900">This month’s schedule</h3>
        {!rows.length ? <EmptyState title="Nothing scheduled this month" /> : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            {rows.map((e) => <li key={e.id} className="relative"><EditRecord resource="calendar" id={e.id} className="right-28 top-1/2 -translate-y-1/2" /><CalendarRow e={e} /></li>)}
          </ul>
        )}
      </Container>
    </>
  );
}
