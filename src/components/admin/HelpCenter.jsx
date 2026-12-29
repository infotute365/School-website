'use client';
import { useContext, useMemo, useState } from 'react';
import Link from 'next/link';
import { MeContext } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { ROLES, GROUPS, CHAPTERS, FAQ, GLOSSARY } from '@/lib/helpContent.js';
import { cn } from '@/lib/utils.js';

const Pin = ({ n }) => <span className="absolute -left-4 top-0 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white shadow">{n}</span>;
const Wrap = ({ pin, children, className }) => <div className={cn('relative', className)}>{pin ? <Pin n={pin} /> : null}{children}</div>;

// Illustrated mock of an admin screen, with numbered pins that match the steps.
function Mock({ parts, title }) {
  return (
    <div className="overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-sm">
      <div className="flex items-center gap-1.5 border-b bg-slate-100 px-3 py-1.5"><i className="h-2.5 w-2.5 rounded-full bg-red-400" /><i className="h-2.5 w-2.5 rounded-full bg-amber-400" /><i className="h-2.5 w-2.5 rounded-full bg-green-400" /><span className="ml-2 text-[11px] text-slate-500">{title}</span></div>
      <div className="space-y-3 bg-slate-50 p-4 pl-5">
        {parts.map((p, i) => {
          switch (p.k) {
            case 'title': return <b key={i} className="block text-navy-900">{p.t}</b>;
            case 'btn': return <Wrap key={i} pin={p.pin} className="inline-block"><span className="mr-2 inline-block rounded-md bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white">{p.t}</span></Wrap>;
            case 'field': return <Wrap key={i} pin={p.pin}><span className="mb-0.5 block text-[11px] font-semibold text-slate-500">{p.t}</span><span className="block rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700">{p.v}</span></Wrap>;
            case 'tabs': return <Wrap key={i} pin={p.pin} className="flex gap-1 border-b">{p.items.map((t) => <span key={t} className={cn('rounded-t-md px-3 py-1.5 text-xs', t === p.active ? 'bg-white font-bold text-navy-900 ring-1 ring-slate-300' : 'text-slate-500')}>{t}</span>)}</Wrap>;
            case 'switch': return <Wrap key={i} pin={p.pin} className="flex items-center gap-2 text-xs"><span className={cn('flex h-4 w-8 items-center rounded-full px-0.5', p.on ? 'justify-end bg-green-500' : 'bg-slate-300')}><i className="h-3 w-3 rounded-full bg-white" /></span>{p.t}</Wrap>;
            case 'note': return <Wrap key={i} pin={p.pin}><div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">{p.t}</div></Wrap>;
            case 'cards': return <Wrap key={i} pin={p.pin} className="grid grid-cols-2 gap-2 sm:grid-cols-3">{p.items.map((c) => <span key={c} className="rounded-lg bg-white px-3 py-2.5 text-xs font-medium shadow-sm ring-1 ring-slate-200">{c}</span>)}</Wrap>;
            case 'table': return <Wrap key={i} pin={p.pin}><table className="w-full overflow-hidden rounded-md bg-white text-xs ring-1 ring-slate-200"><thead className="bg-navy-900 text-white"><tr>{p.cols.map((c, j) => <th key={j} className="px-2 py-1.5 text-left font-semibold">{c}</th>)}</tr></thead><tbody>{p.rows.map((r, j) => <tr key={j} className="border-t">{r.map((c, k) => <td key={k} className="px-2 py-1.5">{c}</td>)}</tr>)}</tbody></table></Wrap>;
            default: return null;
          }
        })}
      </div>
    </div>
  );
}

function Chapter({ c, user }) {
  const allowed = !c.perm || can(user, c.perm);
  return (
    <article id={c.id} className="card scroll-mt-24 break-inside-avoid p-5 print:border print:shadow-none">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-2xl" aria-hidden>{c.icon}</span><h2 className="font-display text-xl font-bold text-navy-900">{c.title}</h2>
        <span className="ml-auto text-xs text-slate-500">⏱ {c.mins} min</span>
      </header>
      <p className="mb-4 text-sm text-slate-600">{c.intro}</p>
      <div className="grid gap-5 md:grid-cols-2">
        <ol className="space-y-2.5 text-sm">
          {c.steps.map((s, i) => <li key={i} className="flex gap-2.5"><span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white">{i + 1}</span><span>{s}</span></li>)}
        </ol>
        <Mock parts={c.mock} title={c.title} />
      </div>
      {c.tips?.map((t, i) => <p key={i} className="mt-3 rounded-md border-l-4 border-green-600 bg-green-50 p-2.5 text-sm">💡 {t}</p>)}
      {c.warns?.map((t, i) => <p key={i} className="mt-3 rounded-md border-l-4 border-amber-500 bg-amber-50 p-2.5 text-sm">⚠ {t}</p>)}
      {c.href && allowed && <Link href={c.href} {...(c.href.startsWith('/?') ? { target: '_blank' } : {})} className="btn btn-outline btn-sm mt-3 print:hidden">Try it → open this screen</Link>}
    </article>
  );
}

export default function HelpCenter() {
  const user = useContext(MeContext);
  const [role, setRole] = useState(user.roleName && /super/i.test(user.roleName) ? 'super' : /admission/i.test(user.roleName || '') ? 'admission' : /editor/i.test(user.roleName || '') ? 'editor' : /admin/i.test(user.roleName || '') ? 'admin' : 'all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return CHAPTERS.filter((c) => (role === 'all' || c.roles.includes(role)) && (!s || [c.title, c.intro, ...c.steps, ...(c.tips || []), ...(c.warns || [])].join(' ').toLowerCase().includes(s)));
  }, [role, q]);
  const faq = useMemo(() => FAQ.filter(([a, b]) => !q.trim() || (a + b).toLowerCase().includes(q.trim().toLowerCase())), [q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div className="mr-auto"><h1 className="font-display text-2xl font-bold text-navy-900">Help &amp; tutorials</h1><p className="text-sm text-slate-500">Step-by-step guides for every part of the admin panel.</p></div>
        <input className="input max-w-xs" placeholder="🔍 Search the guide…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <button className="btn btn-outline" onClick={() => window.print()}>🖨 Print / save PDF</button>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden" role="tablist" aria-label="Choose your role">
        {ROLES.map((r) => <button key={r.key} role="tab" aria-selected={role === r.key} onClick={() => setRole(r.key)} className={cn('rounded-full border px-3.5 py-1.5 text-sm', role === r.key ? 'border-navy-900 bg-navy-900 text-white' : 'border-slate-300 bg-white hover:bg-slate-50')}>{r.icon} {r.label}</button>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="sticky top-20 hidden max-h-[80vh] self-start overflow-y-auto text-sm lg:block print:hidden" aria-label="Chapters">
          {GROUPS.map((g) => { const items = list.filter((c) => c.group === g); if (!items.length) return null; return <div key={g} className="mb-3"><p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">{g}</p>{items.map((c) => <a key={c.id} href={'#' + c.id} className="block rounded px-2 py-1 hover:bg-slate-200">{c.icon} {c.title}</a>)}</div>; })}
          <a href="#faq" className="block rounded px-2 py-1 hover:bg-slate-200">❓ FAQ &amp; glossary</a>
        </nav>
        <div className="space-y-5">
          {GROUPS.map((g) => { const items = list.filter((c) => c.group === g); if (!items.length) return null; return <section key={g} className="space-y-5"><h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">{g}</h2>{items.map((c) => <Chapter key={c.id} c={c} user={user} />)}</section>; })}
          {!list.length && <p className="card p-6 text-slate-500">No chapter matches “{q}”.</p>}
          <section id="faq" className="card scroll-mt-24 p-5">
            <h2 className="mb-3 font-display text-xl font-bold text-navy-900">❓ FAQ &amp; troubleshooting</h2>
            {faq.map(([a, b]) => <details key={a} className="border-t py-2 text-sm" open={!!q}><summary className="cursor-pointer font-semibold">{a}</summary><p className="mt-1 text-slate-600">{b}</p></details>)}
            <h3 className="mb-2 mt-5 font-semibold text-navy-900">Glossary</h3>
            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">{GLOSSARY.map(([t, d]) => <div key={t}><dt className="inline font-semibold">{t}: </dt><dd className="inline text-slate-600">{d}</dd></div>)}</dl>
          </section>
        </div>
      </div>
    </div>
  );
}
