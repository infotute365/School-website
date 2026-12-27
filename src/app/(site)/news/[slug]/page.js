import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { News } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Img, RichText } from '@/components/ui.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const n = await News.findOne({ slug, published: true }).lean();
  return n ? plain(n) : null;
}

export async function generateMetadata({ params }) {
  const n = await load(params.slug);
  if (!n) return { title: 'Story not found' };
  return buildMetadata({ title: n.title, description: n.summary, image: n.image, path: `/news/${n.slug}`, type: 'article' });
}

export default async function Story({ params }) {
  const n = await load(params.slug);
  if (!n) notFound();
  return (
    <>
      <PageHero title={n.title} eyebrow={fmtDate(n.date)} crumbs={[{ label: 'News', href: '/news' }, { label: n.title }]} />
      <Container size="narrow" className="py-12">
        <article className="relative">
          <EditRecord resource="news" id={n.id} className="right-0 -top-6" />
          {n.image && <Img own src={n.image} alt="" className="mb-8 w-full rounded-2xl object-cover shadow-lift" />}
          {n.summary && <p className="mb-6 text-xl text-slate-600">{n.summary}</p>}
          <RichText html={n.content} />
        </article>
        <p className="mt-10"><Link href="/news" className="link">← All news</Link></p>
      </Container>
    </>
  );
}
