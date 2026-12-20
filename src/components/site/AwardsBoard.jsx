'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Img } from '@/components/ui.jsx';
import { cn } from '@/lib/utils.js';
import { AWARD_CATEGORIES, AWARD_LEVELS, AWARD_RANKS } from '@/lib/resources.js';

const CAT = Object.fromEntries(AWARD_CATEGORIES);
const LVL = Object.fromEntries(AWARD_LEVELS);
const RANK = Object.fromEntries(AWARD_RANKS);
const ICON = { gold: '🥇', silver: '🥈', bronze: '🥉', winner: '🏆', runnerup: '🥈', certificate: '📜' };
const CAT_ICON = { academic: '🎓', sports: '🏅', arts: '🎨', school: '🏫', teacher: '👩‍🏫', other: '⭐' };
export const awardIcon = (a) => ICON[a.rank] || CAT_ICON[a.category] || '🏆';

export function AwardCard({ a }) {
  const body = (
    <div className="card card-hover h-full overflow-hidden">
      <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-navy-100 to-gold-200 text-5xl">
        {a.photo ? <Img src={a.photo} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden>{awardIcon(a)}</span>}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-navy-800 shadow">{LVL[a.level] || a.level}</span>
        <span className="absolute right-3 top-3 rounded-full bg-gold-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">{a.year}</span>
        {a.photo && a.rank && <span className="absolute bottom-3 right-3 text-2xl drop-shadow" aria-hidden>{ICON[a.rank]}</span>}
      </div>
      <div className="p-4 text-left">
        <p className="font-display text-base font-bold leading-snug text-navy-900">{a.title}</p>
        {(a.awardee || a.awardedBy) && <p className="mt-1 text-sm text-slate-600">{[a.awardee, a.className].filter(Boolean).join(' · ')}{a.awardee && a.awardedBy ? ' — ' : ''}{a.awardedBy}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5"><span className="badge bg-gold-100 text-gold-800">{CAT[a.category] || a.category}</span>{a.rank && <span className="badge bg-navy-50 text-navy-800">{RANK[a.rank]}</span>}</div>
      </div>
    </div>
  );
  return a.slug ? <Link href={`/achievements/${a.slug}`} className="block h-full">{body}</Link> : body;
}

export function AwardStats({ stats }) {
  if (!stats) return null;
  const items = [[`${stats.total}`, 'Awards won'], [`${stats.high}`, 'National & international'], [`${stats.sports}`, 'Sports awards'], [`${stats.years}`, 'Years of recognition']];
  return (
    <div className="mb-8 grid grid-cols-2 gap-4 rounded-2xl bg-navy-800 p-6 text-center text-white shadow-card sm:grid-cols-4">
      {items.map(([v, l]) => <div key={l}><p className="font-display text-3xl font-bold text-gold-300">{v}</p><p className="mt-1 text-xs text-white/80">{l}</p></div>)}
    </div>
  );
}

function Timeline({ items }) {
  const years = [...new Set(items.map((a) => a.year))].sort((x, y) => y - x);
  return (
    <div className="space-y-8">
      {years.map((y) => (
        <section key={y} className="grid gap-3 sm:grid-cols-[90px_1fr]">
          <h3 className="font-display text-2xl font-bold text-navy-900">{y}</h3>
          <ul className="space-y-3 border-l-4 border-gold-400 pl-5">
            {items.filter((a) => a.year === y).map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[31px] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs ring-2 ring-gold-400" aria-hidden>{awardIcon(a).slice(0, 2)}</span>
                {a.slug ? <Link href={`/achievements/${a.slug}`} className="font-semibold text-navy-900 hover:underline">{a.title}</Link> : <b className="text-navy-900">{a.title}</b>}
                <p className="text-sm text-slate-600">{[LVL[a.level], CAT[a.category], a.awardee, a.awardedBy].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Awards list with filters. `variant="home"` shows category chips only and a limit; "page" adds year/level and the timeline toggle. */
export default function AwardsBoard({ items = [], variant = 'page', limit = 0 }) {
  const [cat, setCat] = useState('');
  const [year, setYear] = useState('');
  const [level, setLevel] = useState('');
  const [view, setView] = useState('cards');
  const page = variant === 'page';
  const cats = AWARD_CATEGORIES.filter(([k]) => items.some((a) => a.category === k));
  const years = useMemo(() => [...new Set(items.map((a) => a.year))].sort((x, y) => y - x), [items]);
  const list = items.filter((a) => (!cat || a.category === cat) && (!year || String(a.year) === year) && (!level || a.level === level));
  const shown = limit && !cat ? list.slice(0, limit) : list;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" className={cn('btn btn-sm', !cat ? 'btn-primary' : 'btn-outline')} onClick={() => setCat('')}>All</button>
        {cats.map(([k, l]) => <button key={k} type="button" className={cn('btn btn-sm', cat === k ? 'btn-primary' : 'btn-outline')} onClick={() => setCat(cat === k ? '' : k)}>{l}</button>)}
        {page && (
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <select className="input !w-auto !py-1.5 text-xs" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year"><option value="">All years</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            <select className="input !w-auto !py-1.5 text-xs" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{AWARD_LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <span className="inline-flex overflow-hidden rounded-lg border border-slate-300 text-xs font-semibold">
              {[['cards', 'Cards'], ['timeline', 'Timeline']].map(([k, l]) => <button key={k} type="button" onClick={() => setView(k)} className={cn('px-3 py-1.5', view === k ? 'bg-navy-800 text-white' : 'bg-white text-slate-600')}>{l}</button>)}
            </span>
          </span>
        )}
      </div>
      {!shown.length
        ? <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-500">No achievements match this selection.</p>
        : page && view === 'timeline' ? <Timeline items={shown} />
          : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((a) => <AwardCard key={a.id} a={a} />)}</div>}
    </div>
  );
}
