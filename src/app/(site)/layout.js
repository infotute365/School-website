import { getSiteSettings } from '@/lib/site.js';
import { EditorProvider } from '@/components/editor/EditorProvider.jsx';
import Header from '@/components/site/Header.jsx';
import Footer from '@/components/site/Footer.jsx';
import { CookieNotice, WhatsAppButton } from '@/components/site/Extras.jsx';
import { env } from '@/lib/env.js';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }) {
  const settings = await getSiteSettings();
  const g = settings.general;
  const ld = {
    '@context': 'https://schema.org', '@type': 'School', name: g.schoolName, url: env.SITE_URL, description: g.tagline || undefined,
    logo: g.logo ? (g.logo.startsWith('/') ? env.SITE_URL + g.logo : g.logo) : undefined,
    email: settings.contact.email || undefined, telephone: settings.contact.phone || undefined,
    address: settings.contact.address ? { '@type': 'PostalAddress', streetAddress: settings.contact.address.replace(/\n/g, ', ') } : undefined,
    sameAs: Object.values(settings.social).filter(Boolean),
  };
  return (
    <EditorProvider>
      <a href="#main" className="sr-only z-[200] rounded bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <Header settings={settings} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer settings={settings} />
      {g.cookieEnabled && <CookieNotice text={g.cookieText} />}
      {g.whatsappEnabled && <WhatsAppButton number={settings.contact.whatsapp} school={g.schoolName} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    </EditorProvider>
  );
}
