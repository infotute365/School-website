'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Img } from '@/components/ui.jsx';
import { COUNCIL_CATEGORIES } from '@/lib/resources.js';
import { cn } from '@/lib/utils.js';

const CAT = Object.fromEntries(COUNCIL_CATEGORIES);
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

function Photo({ m, size }) {
  return (
    <div className={cn('relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-navy-100 to-gold-200 font-display font-bold text-navy-800 shadow-card', size)}>
      {m.photo ? <Img src={m.photo} alt={`${m.name}, ${m.post}`} className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden>{initials(m.name)}</span>}
    </div>
  );
}

export function Hero({ m }) {
  return (
    <article className="relative flex flex-col items-center overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-600 p-6 text-center text-white shadow-lift">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/20" aria-hidden />
      <Photo m={m} size="h-36 w-36 text-4xl" />
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-gold-300">{m.post}</p>
      <h3 className="mt-1 font-display text-2xl font-bold">{m.name}</h3>
      {m.className && <p className="text-sm text-white/80">Class {m.className}</p>}
    </article>
  );
}

export function Tile({ m }) {
  return (
    <article className="card flex flex-col items-center p-4 text-center">
      <Photo m={m} size="h-24 w-24 text-2xl" />
      <p className="mt-3 rounded-full bg-gold-100 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-800">{m.post}</p>
      <h3 className="mt-2 font-display text-base font-bold leading-tight text-navy-900">{m.name}</h3>
      {m.className && <p className="text-xs text-slate-500">Class {m.className}</p>}
    </article>
  );
}

export default function CouncilBoard({ data, cat }) {
  const router = useRouter();
  const { session, sessions, current, members } = data;
  const cats = COUNCIL_CATEGORIES.map(([k]) => k).filter((k) => members.some((m) => m.category === k));
  const active = cats.includes(cat) ? cat : cats[0];
  const list = members.filter((m) => m.category === active);
  const heroes = list.filter((m) => m.featured);
  const rest = list.filter((m) => !m.featured);
  const href = (c) => `/student-council?${new URLSearchParams({ ...(session !== current ? { session } : {}), ...(c ? { cat: c } : {}) })}`;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Council category" className="flex flex-wrap gap-2">
          {cats.map((k) => <Link key={k} href={href(k)} scroll={false} aria-current={k === active ? 'page' : undefined} className={cn('rounded-full border px-4 py-1.5 text-sm font-semibold', k === active ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-navy-400')}>{CAT[k]}</Link>)}
        </nav>
        {sessions.length > 1 && (
          <div><label htmlFor="cs" className="label">Session</label>
            <select id="cs" className="input" value={session} onChange={(e) => router.push(`/student-council?session=${encodeURIComponent(e.target.value)}`)}>
              {sessions.map((s) => <option key={s} value={s}>{s}{s === current ? ' (current)' : ''}</option>)}
            </select></div>
        )}
      </div>
      {!list.length ? <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">The student council for this session will be announced soon.</p> : (
        <>
          {heroes.length > 0 && <div className={cn('mb-8 grid gap-5', heroes.length > 1 ? 'sm:grid-cols-2' : 'mx-auto max-w-md')}>{heroes.map((m) => <Hero key={m.id} m={m} />)}</div>}
          {rest.length > 0 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{rest.map((m) => <Tile key={m.id} m={m} />)}</div>}
        </>
      )}
    </div>
  );
}
