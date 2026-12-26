import { connectDB } from '@/lib/db.js';
import { getCouncil } from '@/lib/site.js';
import { Container, PageHero } from '@/components/ui.jsx';
import CouncilBoard from '@/components/site/CouncilBoard.jsx';
import { AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Student Council', description: 'Meet our student council – Head Boy, Head Girl and office bearers.', path: '/student-council' });

export default async function CouncilPage({ searchParams }) {
  await connectDB();
  const data = await getCouncil(typeof searchParams?.session === 'string' ? searchParams.session : '');
  return (
    <>
      <PageHero title={`Student Council${data.session ? ` ${data.session}` : ''}`} subtitle="Our student leaders, elected to serve and represent their school." crumbs={[{ label: 'Student Council' }]} />
      <Container className="py-12">
        <div className="mb-4 flex justify-end"><AddRecord resource="council" label="Add council member" /></div>
        <CouncilBoard data={data} cat={typeof searchParams?.cat === 'string' ? searchParams.cat : ''} />
      </Container>
    </>
  );
}
