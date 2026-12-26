import Link from 'next/link';
import AlumniForm from '@/components/site/AlumniForm.jsx';
import { Container, PageHero } from '@/components/ui.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Alumni – join or update your details', description: 'Add your details and social pages to the alumni directory.', path: '/alumni/join' });

export default function Join() {
  return (
    <>
      <PageHero title="Join the alumni directory" subtitle="Share your details. They appear on the website after the school office approves them." crumbs={[{ label: 'Alumni', href: '/alumni' }, { label: 'Join' }]} />
      <Container className="max-w-3xl py-12">
        <div className="card p-6 sm:p-8"><AlumniForm /></div>
        <p className="mt-4 text-center text-sm"><Link href="/alumni" className="text-navy-700 underline">← Back to alumni</Link></p>
      </Container>
    </>
  );
}
