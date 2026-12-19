import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { getLeaderByKey, getLeaders, getSiteSettings } from '@/lib/site.js';
import { LeaderPage } from '@/components/site/MessagePage.jsx';
import { buildMetadata } from '@/lib/seo.js';

// Kept so existing links keep working; the content now comes from Leadership messages.
export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Chairman’s Message', path: '/chairman-message' });

export default async function Page() {
  await connectDB();
  const leader = await getLeaderByKey('chairman');
  if (!leader) notFound();
  const [all, settings] = await Promise.all([getLeaders(), getSiteSettings()]);
  return <LeaderPage leader={leader} others={all.filter((l) => l.id !== leader.id)} school={settings.general.schoolName} />;
}
