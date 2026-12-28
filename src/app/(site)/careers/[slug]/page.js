import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Vacancy } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, RichText } from '@/components/ui.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { VacancyBadge, LastDate, ApplyForm } from '@/components/site/CareerBits.jsx';
import { PrintButton } from '@/components/site/TenderForms.jsx';
import { vacancyState } from '@/lib/careers.js';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate, excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const v = await Vacancy.findOne({ slug, published: true }).select('-alertSentAt -reminderSentAt').lean();
  return v ? plain(v) : null;
}

export async function generateMetadata({ params }) {
  const v = await load(params.slug);
  if (!v) return { title: 'Vacancy not found' };
  return buildMetadata({ title: `${v.title} – Careers`, description: excerpt(v.description || `${v.title}: ${v.qualification || 'vacancy'}`, 160), path: `/careers/${v.slug}`, type: 'article' });
}

const Row = ({ k, v }) => (v ? <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</dt><dd className="mt-0.5 text-slate-900">{v}</dd></div> : null);

export default async function VacancyPage({ params }) {
  const v = await load(params.slug);
  if (!v) notFound();
  const state = vacancyState(v);
  return (
    <>
      <PageHero title={v.title} crumbs={[{ label: 'Careers', href: '/careers' }, { label: v.title }]} />
      <Container size="narrow" className="py-12">
        <article className="relative card p-6 sm:p-10">
          <EditRecord resource="vacancies" id={v.id} />
          <div className="mb-5 flex flex-wrap items-center gap-3"><VacancyBadge v={v} className="!text-xs !px-3 !py-1" /><span className="text-sm text-slate-500">{v.department} · {v.jobType}</span></div>
          <dl className="grid gap-x-8 gap-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
            <Row k="Number of posts" v={v.posts} />
            <Row k="Published" v={fmtDate(v.publishDate)} />
            <Row k="Last date to apply" v={<LastDate v={v} />} />
            <Row k="Qualification" v={v.qualification && <span className="whitespace-pre-line">{v.qualification}</span>} />
            <Row k="Experience" v={v.experience} />
            <Row k="Pay" v={v.pay} />
          </dl>
          {v.description && <div className="mt-8"><h2 className="mb-3 font-display text-xl font-bold text-navy-900">Job description and how to apply</h2><RichText html={v.description} /></div>}
          {v.attachment && <a href={`${v.attachment}${/^\/api\/files\//.test(v.attachment) ? `?name=${encodeURIComponent(v.title)}` : ''}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-6">⬇ Full notification</a>}
          <div className="mt-8 flex flex-wrap gap-2"><PrintButton /><Link href="/careers" className="btn btn-outline btn-sm print:hidden">← All vacancies</Link></div>
        </article>
        <section className="card mt-8 p-6 sm:p-8 print:hidden" id="apply">
          <h2 className="font-display text-xl font-bold text-navy-900">Apply online</h2>
          {state === 'open' ? <><p className="mb-4 mt-1 text-sm text-slate-600">Fill in the form and attach your CV. You will get a confirmation email.</p><ApplyForm vacancyId={v.id} /></>
            : <p className="mt-2 text-sm text-slate-600">{state === 'closed' ? 'Applications for this vacancy are closed.' : 'Applications have not opened yet.'} <Link href="/careers/general-application" className="link">Send a general application</Link>.</p>}
        </section>
      </Container>
    </>
  );
}
