import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { getAlumni, getAlumniRoles } from '@/lib/site.js';
import { Container, PageHero } from '@/components/ui.jsx';
import AlumniBoard from '@/components/site/AlumniBoard.jsx';
import { AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Alumni', description: 'Our alumni – where they are now, and how to reach them.', path: '/alumni' });

export default async function AlumniPage() {
  await connectDB();
  const [items, roles] = await Promise.all([getAlumni(), getAlumniRoles()]);
  return (
    <>
      <PageHero title="Our Alumni" subtitle="Once a DPSite, always a DPSite. See where our former students are today." crumbs={[{ label: 'Alumni' }]} />
      <Container className="py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-800 p-5 text-white">
          <p className="max-w-xl text-sm text-white/90">Are you an alumnus? Add your details and your social pages so batch-mates can find you.</p>
          <div className="flex gap-2"><Link href="/alumni/join" className="btn btn-gold">Join / update your details</Link><AddRecord resource="alumni" label="Add alumnus" /></div>
        </div>
        <AlumniBoard items={items} roles={roles} />
      </Container>
    </>
  );
}
