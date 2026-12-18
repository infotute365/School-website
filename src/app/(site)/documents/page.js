import { connectDB } from '@/lib/db.js';
import { MandatoryDocument } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Badge, EmptyState } from '@/components/ui.jsx';
import { PdfActions } from '@/components/site/PdfActions.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { DOCUMENT_CATEGORIES } from '@/lib/resources.js';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Mandatory Public Disclosure', description: 'School recognition, affiliation, safety certificates, fee structure and other mandatory disclosures.', path: '/documents' });

const STATUS = { available: ['green', 'Available'], updating: ['gold', 'Being updated'], not_applicable: ['slate', 'Not applicable'] };

export default async function Documents() {
  await connectDB();
  const docs = (await MandatoryDocument.find({ published: true }).sort({ order: 1, publishDate: -1 }).lean()).map(plain);
  const cats = DOCUMENT_CATEGORIES.map(([c]) => c).filter((c) => docs.some((d) => d.category === c));
  const extra = [...new Set(docs.map((d) => d.category))].filter((c) => !cats.includes(c));
  const all = [...cats, ...extra];
  return (
    <>
      <PageHero title="Mandatory Public Disclosure" subtitle="Official certificates, reports and information as required by the education authorities." crumbs={[{ label: 'Documents' }]} />
      <Container className="py-12">
        <div className="mb-6 flex justify-end"><AddRecord resource="documents" label="Add document" /></div>
        {!docs.length && <EmptyState title="Documents will be published here" />}
        {all.length > 1 && (
          <nav className="mb-8 flex flex-wrap gap-2" aria-label="Jump to category">
            {all.map((c) => <a key={c} href={`#${encodeURIComponent(c)}`} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-600 hover:border-gold-500 hover:text-navy-900">{c}</a>)}
          </nav>
        )}
        <div className="space-y-10">
          {all.map((c) => (
            <section key={c} id={encodeURIComponent(c)} className="scroll-mt-28">
              <h2 className="mb-4 border-l-4 border-gold-400 pl-3 font-display text-xl font-bold text-navy-900">{c}</h2>
              <ul className="space-y-3">
                {docs.filter((d) => d.category === c).map((d) => {
                  const [tone, label] = STATUS[d.docStatus] || STATUS.available;
                  return (
                    <li key={d.id} className="card relative flex flex-wrap items-center gap-4 p-4 sm:p-5">
                      <EditRecord resource="documents" id={d.id} className="right-auto left-2 -top-3" />
                      <span className="text-3xl" aria-hidden>📄</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-navy-900">{d.title}</p>
                        {d.description && <p className="text-sm text-slate-600">{d.description}</p>}
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">{d.publishDate && <span>Published {fmtDate(d.publishDate)}</span>}<Badge tone={tone}>{label}</Badge></p>
                      </div>
                      {d.file && d.docStatus === 'available' ? <PdfActions url={d.file} title={d.title} /> : <span className="text-sm text-slate-400">{d.file ? 'Not available right now' : 'File to be uploaded'}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
