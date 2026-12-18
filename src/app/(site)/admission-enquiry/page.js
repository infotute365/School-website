import Link from 'next/link';
import AdmissionForm from '@/components/site/AdmissionForm.jsx';
import { Container, PageHero } from '@/components/ui.jsx';
import { ContactBlocks } from '@/components/sections/Sections.jsx';
import { getSiteSettings } from '@/lib/site.js';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Admission Enquiry', description: 'Send an admission enquiry online. Our admission team will contact you shortly.', path: '/admission-enquiry' });

export default async function Admission() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHero title="Admission Enquiry" subtitle="Tell us about your child and we will get in touch." crumbs={[{ label: 'Admissions' }]} />
      <Container className="py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="card p-6 sm:p-8">
            <h2 className="mb-1 font-display text-2xl font-bold text-navy-900">Enquiry form</h2>
            <p className="mb-6 text-sm text-slate-500">Fields marked <span className="text-red-500">*</span> are required. You will get a reference number once you submit.</p>
            <AdmissionForm school={settings.general.schoolName} />
          </div>
          <aside className="space-y-5">
            <div className="rounded-2xl bg-navy-900 p-6 text-white">
              <h2 className="font-display text-xl font-bold">Before you apply</h2>
              <p className="mt-2 text-sm text-white/75">Read about eligibility, the admission procedure and the documents you will need.</p>
              <Link href="/admission-information" className="btn btn-gold mt-4">Admission information →</Link>
            </div>
            <ContactBlocks settings={settings} />
          </aside>
        </div>
      </Container>
    </>
  );
}
