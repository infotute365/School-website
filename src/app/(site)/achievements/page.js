import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { getAwards, getAwardStats } from '@/lib/site.js';
import { Container, PageHero, Img } from '@/components/ui.jsx';
import AwardsBoard, { AwardStats, awardIcon } from '@/components/site/AwardsBoard.jsx';
import { AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { AWARD_LEVELS } from '@/lib/resources.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Awards & Achievements', description: 'Awards, medals and recognitions won by our students, teachers and school.', path: '/achievements' });

export default async function AchievementsPage() {
  await connectDB();
  const [items, stats] = await Promise.all([getAwards(), getAwardStats()]);
  const feat = items.find((a) => a.featured);
  const lvl = feat && Object.fromEntries(AWARD_LEVELS)[feat.level];
  return (
    <>
      <PageHero title="Awards & Achievements" subtitle="Celebrating the success of our students, teachers and school." crumbs={[{ label: 'Achievements' }]} />
      <Container className="py-12">
        <div className="mb-4 flex justify-end"><AddRecord resource="awards" label="Add award" /></div>
        <AwardStats stats={stats} />
        {feat && (
          <Link href={feat.slug ? `/achievements/${feat.slug}` : '#'} className="mb-10 grid overflow-hidden rounded-2xl bg-navy-900 text-white shadow-lift md:grid-cols-[1.1fr_1fr]">
            <div className="relative flex min-h-[220px] items-center justify-center bg-gradient-to-br from-navy-600 to-gold-500 text-7xl">
              {feat.photo ? <Img src={feat.photo} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden>{awardIcon(feat)}</span>}
            </div>
            <div className="p-6 sm:p-8">
              <span className="badge bg-gold-100 text-gold-800">Featured · {lvl} · {feat.year}</span>
              <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{feat.title}</h2>
              {(feat.awardee || feat.awardedBy) && <p className="mt-2 text-white/80">{[feat.awardee, feat.awardedBy].filter(Boolean).join(' — ')}</p>}
              <p className="mt-4 text-sm font-semibold text-gold-300">Read more →</p>
            </div>
          </Link>
        )}
        <AwardsBoard items={items} variant="page" />
      </Container>
    </>
  );
}
