import { connectDB } from '@/lib/db.js';
import { PrincipalMessage } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { MessagePage } from '@/components/site/MessagePage.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Principal’s Message', path: '/principal-message' });

export default async function Page() {
  await connectDB();
  const m = await PrincipalMessage.findOne({ published: true }).sort({ updatedAt: -1 }).lean();
  return <MessagePage msg={m ? plain(m) : null} resource="principal" title="Principal’s Message" role="Principal" />;
}
