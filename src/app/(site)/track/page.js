import { Container, PageHero } from '@/components/ui.jsx';
import { TrackLookup } from '@/components/site/TrackBits.jsx';
import { parseTrack } from '@/lib/track.js';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Track your application', description: 'Check the status of your admission application, message, tender query or job application.', path: '/track', noindex: true });

export default function Track({ searchParams }) {
  const p = parseTrack(searchParams?.ref);
  return (
    <>
      <PageHero title="Track your application" subtitle="Admission, contact message, tender query or job application: type your tracking number." crumbs={[{ label: 'Track' }]} />
      <Container size="narrow" className="py-12"><TrackLookup initial={p?.code || ''} /></Container>
    </>
  );
}
