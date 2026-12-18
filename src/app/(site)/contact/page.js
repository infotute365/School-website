import ContactForm from '@/components/site/ContactForm.jsx';
import { Container, PageHero } from '@/components/ui.jsx';
import { ContactBlocks, MapEmbed } from '@/components/sections/Sections.jsx';
import { EditSettings } from '@/components/editor/RecordButtons.jsx';
import { getSiteSettings } from '@/lib/site.js';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Contact Us', description: 'Get in touch with the school office — address, phone, email and map.', path: '/contact' });

export default async function Contact() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHero title="Contact Us" subtitle="We’d love to hear from you." crumbs={[{ label: 'Contact' }]} />
      <Container className="py-12">
        <div className="mb-4 flex justify-end"><EditSettings group="contact" label="Edit contact details" /></div>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="card p-6 sm:p-8"><h2 className="mb-5 font-display text-2xl font-bold text-navy-900">Send us a message</h2><ContactForm /></div>
          <div className="space-y-6"><ContactBlocks settings={settings} /><MapEmbed settings={settings} className="h-72" /></div>
        </div>
      </Container>
    </>
  );
}
