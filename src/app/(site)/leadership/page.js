import { connectDB } from '@/lib/db.js';
import { getLeaders } from '@/lib/site.js';
import { LeadershipIndex } from '@/components/site/MessagePage.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Leadership Messages', description: 'Messages from our Chairman, Principal and school leadership.', path: '/leadership' });

export default async function Page() {
  await connectDB();
  return <LeadershipIndex leaders={await getLeaders()} />;
}
