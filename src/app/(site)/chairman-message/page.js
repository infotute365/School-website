import { connectDB } from '@/lib/db.js';
import { ChairmanMessage } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { MessagePage } from '@/components/site/MessagePage.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Chairman’s Message', path: '/chairman-message' });

export default async function Page() {
  await connectDB();
  const m = await ChairmanMessage.findOne({ published: true }).sort({ updatedAt: -1 }).lean();
  return <MessagePage msg={m ? plain(m) : null} resource="chairman" title="Chairman’s Message" role="Chairman" />;
}
