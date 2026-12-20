'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { cn } from '@/lib/utils.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Fixed, meaning-bearing colours (kept independent of the school theme so types stay recognisable).
export const CAL_TYPES = [
  { key: 'holiday', label: 'Holidays', one: 'Holiday', color: '#dc2626', tag: 'bg-red-100 text-red-700' },
  { key: 'exam', label: 'Exams', one: 'Examination', color: '#fb923c', tag: 'bg-orange-100 text-orange-700' },
  { key: 'ptm', label: 'Parent-teacher meetings', one: 'Parent-Teacher Meeting', color: '#7c3aed', tag: 'bg-violet-100 text-violet-700' },
  { key: 'activity', label: 'School activities', one: 'School activity', color: '#0891b2', tag: 'bg-cyan-100 text-cyan-700' },
  { key: 'event', label: 'Events', one: 'Event', color: '#12b76a', tag: 'bg-emerald-100 text-emerald-700' },
  { key: 'other', label: 'Other', one: 'Other', color: '#64748b', tag: 'bg-slate-100 text-slate-700' },
];
const T = Object.fromEntries(CAL_TYPES.map((t) => [t.key, t]));
const typeOf = (k) => T[k] || T.other;

const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const ymd = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const short = (s) => parse(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = (s) => parse(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const range = (e) => (e.end && e.end !== e.start ? `${short(e.start)} – ${short(e.end)}` : short(e.start));
const overlaps = (e, a, b) => e.start <= b && e.end >= a;

function Tile({ e }) {
  const c = typeOf(e.type).color;
  const d = parse(e.start);
  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-center leading-none text-white" style={{ background: c }}>
      <span className="font-display text-xl font-bold">{String(d.getUTCDate()).padStart(2, '0')}</span>
      <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider opacity-90">{d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</span>
    </div>
  );
}

function Row({ e }) {
  const t = typeOf(e.type);
  const body = (
    <>
      <Tile e={e} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-semibold text-navy-900">{e.title}</p>
        <p className="text-sm text-slate-500">{range(e)}{e.note ? ` · ${e.note}` : ''}</p>
      </div>
      <span className={cn('badge shrink-0', t.tag)}>{t.one}</span>
    </>
  );
  return (
    <li className="relative">
      {e.kind === 'calendar' && <EditRecord resource="calendar" id={e.id} className="right-28 top-1/2 -translate-y-1/2" />}
      {e.href
        ? <Link href={e.href} className="flex items-center gap-4 p-4 transition hover:bg-navy-50/60 sm:p-4">{body}</Link>
        : <div className="flex items-center gap-4 p-4">{body}</div>}
    </li>
  );
}

function MonthPanel({ items, view, setView, selected, setSelected, today, filter }) {
  const { y, m } = view;
  const first = new Date(Date.UTC(y, m, 1));
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const monthItems = useMemo(() => items.filter((e) => overlaps(e, ymd(y, m, 1), ymd(y, m, days))), [items, y, m, days]);
  const typesOn = (day) => {
    const k = ymd(y, m, day);
    return [...new Set(monthItems.filter((e) => e.start <= k && e.end >= k && (!filter || e.type === filter)).map((e) => e.type))];
  };
  const go = (n) => { const d = new Date(Date.UTC(y, m + n, 1)); setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); setSelected(''); };
  const used = CAL_TYPES.filter((t) => items.some((e) => e.type === t.key));
  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card lg:sticky lg:top-24" aria-label="Monthly calendar">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => go(-1)} className="btn btn-ghost btn-sm" aria-label="Previous month">‹</button>
        <h3 className="font-display text-base font-bold text-navy-900">{MONTHS[m]} {y}</h3>
        <button type="button" onClick={() => go(1)} className="btn btn-ghost btn-sm" aria-label="Next month">›</button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-bold uppercase text-slate-400">{DOW.map((d, i) => <div key={i} className="py-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const k = ymd(y, m, day);
          const ty = typesOn(day);
          const isSel = selected === k;
          return (
            <button
              key={i} type="button" onClick={() => setSelected(isSel ? '' : k)} aria-pressed={isSel}
              aria-label={`${long(k)}${ty.length ? `, ${ty.length} item${ty.length > 1 ? 's' : ''}` : ''}`}
              className={cn('mx-auto flex h-10 w-10 flex-col items-center justify-center rounded-lg text-sm transition',
                isSel ? 'bg-navy-800 font-bold text-white' : 'text-slate-700 hover:bg-navy-50', k === today && !isSel && 'ring-2 ring-gold-500 font-bold')}
            >
              <span>{day}</span>
              <span className="mt-0.5 flex h-1.5 gap-0.5">{ty.slice(0, 3).map((t) => <i key={t} className="block h-1.5 w-1.5 rounded-full" style={{ background: isSel ? '#fff' : typeOf(t).color }} />)}</span>
            </button>
          );
        })}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
        {used.map((t) => <li key={t.key} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />{t.label}</li>)}
      </ul>
      <p className="mt-3 rounded-lg bg-navy-50 px-3 py-2 text-xs text-navy-800">
        {selected ? <>Showing <b>{long(selected)}</b> · <button type="button" className="font-semibold underline" onClick={() => setSelected('')}>clear</button></> : `${monthItems.length} item${monthItems.length === 1 ? '' : 's'} in ${MONTHS[m]}. Tap a date to see its schedule.`}
      </p>
    </aside>
  );
}

/**
 * Academic calendar: filterable list on the left, month picker on the right.
 * `limit` caps the list (home page); `moreHref` shows a link to the full page.
 */
export default function CalendarBoard({ feed, limit = 0, moreHref = '', actions = null }) {
  const items = feed?.items || [];
  const today = feed?.today || new Date().toISOString().slice(0, 10);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState('');
  const [view, setView] = useState(() => { const d = parse(today); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const nowMonth = parse(today);
  const isCurrent = view.y === nowMonth.getUTCFullYear() && view.m === nowMonth.getUTCMonth();

  const { list, heading } = useMemo(() => {
    const base = items.filter((e) => !filter || e.type === filter);
    if (selected) return { list: base.filter((e) => overlaps(e, selected, selected)), heading: `On ${long(selected)}` };
    if (!isCurrent) {
      const a = ymd(view.y, view.m, 1); const b = ymd(view.y, view.m, new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate());
      return { list: base.filter((e) => overlaps(e, a, b)), heading: `${MONTHS[view.m]} ${view.y}` };
    }
    return { list: base.filter((e) => e.end >= today), heading: 'Upcoming' };
  }, [items, filter, selected, isCurrent, view, today]);

  const shown = limit && !selected && isCurrent ? list.slice(0, limit) : list;
  const usedTypes = CAL_TYPES.filter((t) => items.some((e) => e.type === t.key));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="order-2 min-w-0 lg:order-1">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFilter('')} className={cn('btn btn-sm', !filter ? 'btn-primary' : 'btn-outline')}>All</button>
          {usedTypes.map((t) => (
            <button key={t.key} type="button" onClick={() => setFilter(filter === t.key ? '' : t.key)} className={cn('btn btn-sm', filter === t.key ? 'btn-primary' : 'btn-outline')}>
              <i className="h-2 w-2 rounded-full" style={{ background: t.color }} />{t.label}
            </button>
          ))}
          {actions && <span className="ml-auto flex items-center gap-2">{actions}</span>}
        </div>
        <h3 className="mb-3 font-display text-xl font-bold text-navy-900">{heading}</h3>
        {!shown.length
          ? <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-500">{selected || !isCurrent ? 'Nothing scheduled for this selection.' : 'The calendar will be published soon.'}</p>
          : <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">{shown.map((e) => <Row key={`${e.kind}-${e.id}`} e={e} />)}</ul>}
        {moreHref && <div className="mt-5 text-center"><Link href={moreHref} className="btn btn-outline">Full academic calendar →</Link></div>}
      </div>
      <div className="order-1 lg:order-2"><MonthPanel items={items} view={view} setView={setView} selected={selected} setSelected={setSelected} today={today} filter={filter} /></div>
    </div>
  );
}
