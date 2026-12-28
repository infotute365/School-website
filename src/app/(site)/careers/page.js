import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Vacancy } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { pageParams } from '@/lib/site.js';
import { escapeRegex } from '@/lib/text.js';
import { Container, PageHero, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { VacancyBadge, LastDate, VacancySubscribe } from '@/components/site/CareerBits.jsx';
import { VACANCY_DEPARTMENTS } from '@/lib/careers.js';
import { buildMetadata } from '@/lib/seo.js';
import { cn, fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Careers', description: 'Current job openings and how to apply.', path: '/careers' });

export default async function Careers({ searchParams }) {
  await connectDB();
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const dept = VACANCY_DEPARTMENTS.includes(searchParams.department) ? searchParams.department : '';
  const view = searchParams.view === 'closed' ? 'closed' : 'open';
  const { page, size, skip } = pageParams(searchParams, 12);
  const now = new Date();
  const and = [{ published: true }, view === 'open' ? { closingDate: { $gte: now }, publishDate: { $lte: now } } : { closingDate: { $lt: now } }];
  if (dept) and.push({ department: dept });
  if (q) { const re = { $regex: escapeRegex(q), $options: 'i' }; and.push({ $or: [{ title: re }, { description: re }, { qualification: re }] }); }
  const f = { $and: and };
  const [rows, total] = await Promise.all([Vacancy.find(f).select('-description').sort(view === 'open' ? { closingDate: 1 } : { closingDate: -1 }).skip(skip).limit(size).lean(), Vacancy.countDocuments(f)]);
  const items = rows.map(plain);
  const tab = (v, l) => <Link key={v} href={`/careers?${new URLSearchParams({ ...(q && { q }), ...(dept && { department: dept }), view: v })}`} className={cn('btn btn-sm', view === v ? 'btn-primary' : 'btn-outline')}>{l}</Link>;
  return (
    <>
      <PageHero title="Careers" subtitle="Join our team. Current vacancies and how to apply." crumbs={[{ label: 'Careers' }]} />
      <Container className="py-12">
        {searchParams.unsubscribed && <p className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900" role="status">You have been unsubscribed from vacancy alerts.</p>}
        <form className="mb-6 grid gap-3 md:grid-cols-[1fr_220px_auto]" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search by post or qualification…" className="input" aria-label="Search vacancies" />
          <select name="department" defaultValue={dept} className="input" aria-label="Department"><option value="">All departments</option>{VACANCY_DEPARTMENTS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <input type="hidden" name="view" value={view} />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="mb-5 flex flex-wrap items-center gap-2">{tab('open', 'Open vacancies')}{tab('closed', 'Closed')}<span className="ml-auto flex gap-2"><AddRecord resource="vacancies" label="Add vacancy" /><Link href="/careers/general-application" className="btn btn-gold btn-sm">Send a general application</Link></span></div>
        {!items.length ? <EmptyState title={view === 'open' ? 'No open vacancies right now' : 'No closed vacancies'} text={view === 'open' ? 'You can still send a general application and we will keep your CV on file.' : 'Nothing here yet.'} /> : (
          <ul className="space-y-3">
            {items.map((v) => (
              <li key={v.id} className="relative flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="min-w-0 flex-1">
                  <Link href={`/careers/${v.slug}`} className="font-display text-lg font-bold text-navy-900 hover:text-gold-700 hover:underline">{v.title}</Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600"><span className="rounded-full bg-navy-50 px-2 py-0.5 font-semibold text-navy-800">{v.department}</span><span>{v.jobType}</span>{v.posts > 1 && <span>{v.posts} posts</span>}{v.experience && <span>{v.experience}</span>}</p>
                  {v.qualification && <p className="mt-1 text-sm text-slate-700">{v.qualification}</p>}
                  <p className="mt-1 text-xs text-slate-500">Published {fmtDate(v.publishDate)} · Last date <LastDate v={v} /></p>
                </div>
                <div className="flex flex-col items-end gap-2"><VacancyBadge v={v} />{view === 'open' && <Link href={`/careers/${v.slug}`} className="btn btn-primary btn-sm">View and apply</Link>}</div>
                <EditRecord resource="vacancies" id={v.id} className="right-2 top-2" />
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/careers" params={{ q, department: dept, view }} />
        <section className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="font-display text-xl font-bold text-navy-900">Get an email when a new vacancy is published</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600">You can unsubscribe from any email.</p>
          <VacancySubscribe />
        </section>
      </Container>
    </>
  );
}
