import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { searchSite } from '@/lib/search.js';
import { Container, PageHero, Badge, EmptyState } from '@/components/ui.jsx';
import { fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search', robots: { index: false } };

export default async function Search({ searchParams }) {
  const q = String(searchParams.q || '').trim().slice(0, 80);
  let results = [];
  if (q.length >= 2) { await connectDB(); results = await searchSite(q); }
  return (
    <>
      <PageHero title="Search" crumbs={[{ label: 'Search' }]} />
      <Container size="narrow" className="py-12">
        <form role="search" className="mb-8 flex gap-2"><input type="search" name="q" defaultValue={q} className="input" placeholder="Search notices, events, teachers, documents…" aria-label="Search the website" autoFocus /><button className="btn btn-primary">Search</button></form>
        {q.length >= 2 && <p className="mb-4 text-sm text-slate-500">{results.length} result{results.length === 1 ? '' : 's'} for “{q}”</p>}
        {q.length > 0 && q.length < 2 && <p className="text-sm text-slate-500">Type at least 2 characters.</p>}
        {q.length >= 2 && !results.length && <EmptyState title="No results found" text="Check the spelling or try a different word." />}
        <ul className="space-y-3">
          {results.map((r) => (
            <li key={r.type + r.url + r.title}>
              <Link href={r.url} className="card card-hover block p-4">
                <div className="flex flex-wrap items-center gap-2"><Badge tone="navy">{r.type}</Badge>{r.date && <span className="text-xs text-slate-500">{fmtDate(r.date)}</span>}</div>
                <p className="mt-1 font-semibold text-navy-900">{r.title}</p>
                {r.snippet && <p className="text-sm text-slate-600">{r.snippet}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
