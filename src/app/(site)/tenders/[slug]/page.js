import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Tender } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, RichText } from '@/components/ui.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { TenderBadge, ClosingCell } from '@/components/site/TenderBits.jsx';
import { TenderQueryForm, PrintButton } from '@/components/site/TenderForms.jsx';
import { tenderState } from '@/lib/tenders.js';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate, fmtDateTime, excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const t = await Tender.findOne({ slug, published: true }).select('-alertSentAt -reminderSentAt').lean();
  return t ? plain(t) : null;
}

export async function generateMetadata({ params }) {
  const t = await load(params.slug);
  if (!t) return { title: 'Tender not found' };
  return buildMetadata({ title: `${t.tenderNo ? t.tenderNo + ' – ' : ''}${t.title}`, description: excerpt(t.description || `Tender: ${t.title}`, 160), path: `/tenders/${t.slug}`, type: 'article' });
}

const Row = ({ k, v }) => (v ? <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</dt><dd className="mt-0.5 text-slate-900">{v}</dd></div> : null);

export default async function TenderPage({ params }) {
  const t = await load(params.slug);
  if (!t) notFound();
  const state = tenderState(t);
  const open = state === 'open';
  const docs = (t.documents || []).filter((d) => d.file);
  const corr = [...(t.corrigenda || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  return (
    <>
      <PageHero title={t.title} crumbs={[{ label: 'Tenders', href: '/tenders' }, { label: t.tenderNo || t.category }]} />
      <Container size="narrow" className="py-12">
        <article className="relative card p-6 sm:p-10">
          <EditRecord resource="tenders" id={t.id} />
          <div className="mb-5 flex flex-wrap items-center gap-3"><TenderBadge t={t} className="!text-xs !px-3 !py-1" /><span className="text-sm text-slate-500">{t.category}</span></div>
          <dl className="grid gap-x-8 gap-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
            <Row k="Tender no." v={t.tenderNo} />
            <Row k="Published" v={fmtDate(t.publishDate)} />
            <Row k="Last date for pre-bid queries" v={t.queryDate && fmtDateTime(t.queryDate)} />
            <Row k="Closing date" v={<ClosingCell t={t} />} />
            <Row k="Opening date" v={t.openingDate && fmtDateTime(t.openingDate)} />
            <Row k="Estimated value" v={t.estimatedValue} />
            <Row k="EMD / earnest money" v={t.emd} />
            <Row k="Tender fee" v={t.fee} />
            <Row k="Contact" v={t.contact && <span className="whitespace-pre-line">{t.contact}</span>} />
          </dl>
          {state === 'awarded' && (
            <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-5 text-sm">
              <p className="font-display text-lg font-bold text-violet-900">Awarded</p>
              <dl className="mt-2 grid gap-3 sm:grid-cols-3"><Row k="Awarded to" v={t.awardee} /><Row k="Amount" v={t.awardAmount} /><Row k="Date" v={t.awardDate && fmtDate(t.awardDate)} /></dl>
              {t.awardNotice && <a href={t.awardNotice} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3">⬇ Award notice</a>}
            </div>
          )}
          {state === 'cancelled' && <div className="mt-6 rounded-xl border border-slate-300 bg-slate-100 p-5 text-sm"><p className="font-display text-lg font-bold text-slate-800">Tender cancelled</p>{t.cancelReason && <p className="mt-1 text-slate-700">{t.cancelReason}</p>}</div>}
          {t.description && <div className="mt-8"><h2 className="mb-3 font-display text-xl font-bold text-navy-900">Details</h2><RichText html={t.description} /></div>}
          {docs.length > 0 && (
            <section className="mt-8"><h2 className="mb-3 font-display text-xl font-bold text-navy-900">Documents</h2>
              <ul className="grid gap-2 sm:grid-cols-2">{docs.map((d, i) => <li key={i}><a href={`${d.file}${/^\/api\/files\//.test(d.file) ? `?name=${encodeURIComponent(d.title)}` : ''}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-navy-800 transition hover:border-gold-400 hover:bg-gold-50"><span>📄 {d.title}</span><span aria-hidden>⬇</span></a></li>)}</ul>
            </section>
          )}
          {corr.length > 0 && (
            <section className="mt-8"><h2 className="mb-3 font-display text-xl font-bold text-navy-900">Corrigenda and updates</h2>
              <ol className="space-y-3">{corr.map((c, i) => <li key={i} className="border-l-4 border-gold-400 pl-4 text-sm"><b className="text-navy-900">{fmtDate(c.date)}</b> · {c.text}{c.file && <> · <a href={c.file} target="_blank" rel="noopener noreferrer" className="link font-semibold">⬇ File</a></>}</li>)}</ol>
            </section>
          )}
          <div className="mt-8 flex flex-wrap gap-2"><PrintButton /><Link href="/tenders" className="btn btn-outline btn-sm print:hidden">← All tenders</Link></div>
        </article>
        {open && (
          <section className="card mt-8 p-6 sm:p-8 print:hidden"><h2 className="font-display text-xl font-bold text-navy-900">Pre-bid query or expression of interest</h2>
            <p className="mb-4 mt-1 text-sm text-slate-600">Ask a question about this tender or tell us you intend to bid. Replies are sent to your email.</p>
            <TenderQueryForm tenderId={t.id} />
          </section>
        )}
      </Container>
    </>
  );
}
