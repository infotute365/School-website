import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { getLeaders, getSiteSettings } from '@/lib/site.js';
import { LeaderPage } from '@/components/site/MessagePage.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const all = await getLeaders();
  return { leader: all.find((l) => l.slug === slug), others: all.filter((l) => l.slug !== slug) };
}

export async function generateMetadata({ params }) {
  const { leader } = await load(params.slug);
  return buildMetadata({ title: leader ? `${leader.designation || 'Leadership'}’s Message – ${leader.name}` : 'Leadership', path: `/leadership/${params.slug}` });
}

export default async function Page({ params }) {
  const { leader, others } = await load(params.slug);
  if (!leader) notFound();
  const settings = await getSiteSettings();
  return <LeaderPage leader={leader} others={others} school={settings.general.schoolName} />;
}
