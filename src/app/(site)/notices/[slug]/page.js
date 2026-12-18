import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Notice } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { today } from '@/lib/site.js';
import { Container, PageHero, Badge, RichText } from '@/components/ui.jsx';
import { PdfActions } from '@/components/site/PdfActions.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate, excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const n = await Notice.findOne({ slug, published: true }).lean();
  return n ? plain(n) : null;
}

export async function generateMetadata({ params }) {
  const n = await load(params.slug);
  if (!n) return { title: 'Notice not found' };
  return buildMetadata({ title: n.title, description: excerpt(n.description, 160), path: `/notices/${n.slug}`, type: 'article' });
}

export default async function NoticePage({ params }) {
  const n = await load(params.slug);
  if (!n) notFound();
  const expired = n.expiryDate && new Date(n.expiryDate) < today();
  return (
    <>
      <PageHero title={n.title} crumbs={[{ label: 'Notices', href: '/notices' }, { label: n.category }]} />
      <Container size="narrow" className="py-12">
        <article className="relative card p-6 sm:p-10">
          <EditRecord resource="notices" id={n.id} />
          <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {n.important && <Badge tone="red">Important</Badge>}
            <Badge tone="navy">{n.category}</Badge>
            {expired ? <Badge tone="slate">Expired {fmtDate(n.expiryDate)}</Badge> : <Badge tone="green">Active</Badge>}
            <span>Published {fmtDate(n.publishDate)}</span>
          </div>
          <RichText html={n.description} />
          {n.attachment && (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 font-semibold text-navy-900">📄 Attachment</p>
              <PdfActions url={n.attachment} title={n.title} size="md" />
            </div>
          )}
        </article>
        <p className="mt-6"><Link href="/notices" className="link">← Back to all notices</Link></p>
      </Container>
    </>
  );
}
