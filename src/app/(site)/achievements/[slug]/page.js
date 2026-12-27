import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Award } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Img, Badge, RichText } from '@/components/ui.jsx';
import { GalleryGrid } from '@/components/site/GalleryGrid.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { excerpt, fmtDate } from '@/lib/utils.js';
import { AWARD_CATEGORIES, AWARD_LEVELS, AWARD_RANKS } from '@/lib/resources.js';

export const dynamic = 'force-dynamic';
const label = (list, v) => (list.find(([k]) => k === v) || [])[1] || v;

async function load(slug) {
  await connectDB();
  const a = await Award.findOne({ slug, published: true }).lean();
  return a ? plain(a) : null;
}

export async function generateMetadata({ params }) {
  const a = await load(params.slug);
  if (!a) return { title: 'Achievement not found' };
  return buildMetadata({ title: a.title, description: excerpt(a.description, 160) || [a.awardee, a.awardedBy].filter(Boolean).join(' – '), image: a.photo, path: `/achievements/${a.slug}` });
}

export default async function AwardPage({ params }) {
  const a = await load(params.slug);
  if (!a) notFound();
  const rows = [['Year', a.date ? fmtDate(a.date) : a.year], ['Level', label(AWARD_LEVELS, a.level)], a.rank && ['Position', label(AWARD_RANKS, a.rank)], a.awardee && ['Awarded to', [a.awardee, a.className].filter(Boolean).join(' · ')], a.awardedBy && ['Awarded by', a.awardedBy]].filter(Boolean);
  return (
    <>
      <PageHero title={a.title} eyebrow={label(AWARD_CATEGORIES, a.category)} crumbs={[{ label: 'Achievements', href: '/achievements' }, { label: a.title }]} />
      <Container className="relative py-12">
        <EditRecord resource="awards" id={a.id} className="right-4 top-0" />
        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <div>
            {a.photo && <Img own src={a.photo} alt="" className="mb-8 aspect-[16/9] w-full rounded-2xl object-cover shadow-lift" />}
            <RichText html={a.description} />
            {a.photos?.length > 0 && (<section className="mt-12"><h2 className="mb-4 font-display text-2xl font-bold text-navy-900">Photographs</h2><GalleryGrid items={a.photos.map((url) => ({ url, alt: a.title }))} /></section>)}
          </div>
          <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <Badge tone="gold">{label(AWARD_CATEGORIES, a.category)}</Badge>
            <dl className="mt-4 space-y-3">{rows.map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-wider text-gold-600">{k}</dt><dd>{v}</dd></div>)}</dl>
          </aside>
        </div>
        <p className="mt-10"><Link href="/achievements" className="link">← All achievements</Link></p>
      </Container>
    </>
  );
}
