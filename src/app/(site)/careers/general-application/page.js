import { Container, PageHero } from '@/components/ui.jsx';
import { ApplyForm } from '@/components/site/CareerBits.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'General application', description: 'Send your CV for future openings.', path: '/careers/general-application' });

export default function General() {
  return (
    <>
      <PageHero title="General application" subtitle="No suitable vacancy right now? Send your CV and we will keep it on file." crumbs={[{ label: 'Careers', href: '/careers' }, { label: 'General application' }]} />
      <Container size="narrow" className="py-12"><div className="card p-6 sm:p-8"><ApplyForm /></div></Container>
    </>
  );
}
