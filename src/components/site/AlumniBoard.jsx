'use client';
import { useMemo, useState } from 'react';
import { Img } from '@/components/ui.jsx';
import SocialIcons from './Social.jsx';
import { cn } from '@/lib/utils.js';

const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

function Card({ a, big }) {
  return (
    <article className={cn('card flex h-full flex-col items-center p-5 text-center', big && 'border-gold-300 bg-gradient-to-b from-gold-50 to-white')}>
      <div className={cn('relative flex items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-navy-100 to-gold-200 font-display font-bold text-navy-800 shadow-card', big ? 'h-28 w-28 text-3xl' : 'h-24 w-24 text-2xl')}>
        {a.photo ? <Img src={a.photo} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden>{initials(a.name)}</span>}
      </div>
      <h3 className="mt-3 font-display text-lg font-bold leading-tight text-navy-900">{a.name}</h3>
      <p className="mt-0.5 text-sm font-semibold text-gold-700">Batch {a.batch}</p>
      {(a.profession || a.organisation) && <p className="mt-1 text-sm text-slate-700">{[a.profession, a.organisation].filter(Boolean).join(', ')}</p>}
      {a.city && <p className="text-xs text-slate-500">📍 {a.city}</p>}
      {a.bio && <p className="mt-2 text-sm italic text-slate-600">“{a.bio}”</p>}
      <SocialIcons item={a} name={a.name} className="mt-auto justify-center pt-3" />
    </article>
  );
}

export default function AlumniBoard({ items }) {
  const [q, setQ] = useState('');
  const [batch, setBatch] = useState('');
  const batches = useMemo(() => [...new Set(items.map((a) => a.batch))].sort((x, y) => y - x), [items]);
  const shown = items.filter((a) => (!batch || String(a.batch) === batch) && (!q || [a.name, a.profession, a.organisation, a.city].join(' ').toLowerCase().includes(q.toLowerCase())));
  const featured = !q && !batch ? shown.filter((a) => a.featured) : [];
  const rest = shown.filter((a) => !featured.includes(a));
  return (
    <div>
      {featured.length > 0 && (
        <section aria-label="Featured alumni" className="mb-10">
          <h2 className="mb-4 font-display text-2xl font-bold text-navy-900">In the spotlight</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map((a) => <Card key={a.id} a={a} big />)}</div>
        </section>
      )}
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1"><label className="label" htmlFor="al-q">Search alumni</label><input id="al-q" type="search" className="input" placeholder="Name, profession, organisation or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div><label className="label" htmlFor="al-b">Batch</label><select id="al-b" className="input" value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b} value={b}>{b}</option>)}</select></div>
      </div>
      {rest.length === 0 && !featured.length ? <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">{items.length ? 'No alumni match your search.' : 'Alumni profiles will appear here soon.'}</p> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{rest.map((a) => <Card key={a.id} a={a} />)}</div>
      )}
    </div>
  );
}
