import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Topper } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { getSessionRange } from '@/lib/site.js';
import { Container, PageHero, Avatar, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { cn } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Toppers & Academic Achievements', description: 'Our star performers — class-wise toppers and academic achievements.', path: '/toppers' });

export default async function Toppers({ searchParams }) {
  await connectDB();
  const sess = await getSessionRange();
  const years = (await Topper.distinct('academicYear', { published: true, ...(sess && { academicYear: { $in: sess.variants } }) })).sort().reverse();
  const year = years.includes(searchParams.year) ? searchParams.year : years[0];
  const all = year ? (await Topper.find({ published: true, academicYear: year }).sort({ className: 1, rank: 1 }).lean()).map(plain) : [];
  const classes = [...new Set(all.map((t) => t.className))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const cls = classes.includes(searchParams.class) ? searchParams.class : '';
  const shown = cls ? all.filter((t) => t.className === cls) : all;
  const groups = [...new Set(shown.map((t) => t.className))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const href = (y, c) => `/toppers?${new URLSearchParams({ year: y, ...(c && { class: c }) })}`;
  return (
    <>
      <PageHero title="Toppers & Achievements" subtitle="Celebrating hard work and academic excellence." crumbs={[{ label: 'Toppers' }]} />
      <Container className="py-12">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-slate-600">Academic year:</span>
          {years.map((y) => <Link key={y} href={href(y, '')} className={cn('btn btn-sm', y === year ? 'btn-primary' : 'btn-outline')}>{y}</Link>)}
          <span className="ml-auto"><AddRecord resource="toppers" label="Add topper" /></span>
        </div>
        {classes.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2 text-xs">
            <Link href={href(year, '')} className={cn('rounded-full border px-3 py-1', !cls ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 text-slate-600')}>All classes</Link>
            {classes.map((c) => <Link key={c} href={href(year, c)} className={cn('rounded-full border px-3 py-1', cls === c ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 text-slate-600 hover:border-navy-500')}>{c}</Link>)}
          </div>
        )}
        {!all.length && <EmptyState title="No toppers published yet" />}
        <div className="space-y-12">
          {groups.map((g) => (
            <section key={g}>
              <h2 className="mb-5 border-l-4 border-gold-400 pl-3 font-display text-2xl font-bold text-navy-900">{g}</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {shown.filter((t) => t.className === g).map((t) => (
                  <article key={t.id} className="card relative flex gap-4 p-5">
                    <EditRecord resource="toppers" id={t.id} />
                    <div className="relative shrink-0">
                      <Avatar src={t.photo} name={t.name} className="h-24 w-24 text-3xl ring-4 ring-gold-200" rounded="rounded-2xl" />
                      {t.rank && <span className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-950 shadow">#{t.rank}</span>}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-navy-900">{t.name}</h3>
                      <p className="text-sm text-slate-500">{[t.exam, t.academicYear].filter(Boolean).join(' · ')}</p>
                      {t.percentage && <p className="font-display text-2xl font-bold text-gold-600">{t.percentage}</p>}
                      {t.description && <p className="mt-1 text-sm text-slate-600">{t.description}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
