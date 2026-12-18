import './globals.css';
import { env } from '@/lib/env.js';
import { getSeo, getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  let settings = null;
  let seo = {};
  try { [settings, seo] = await Promise.all([getSiteSettings(), getSeo()]); } catch { /* database offline: fall back to neutral defaults */ }
  const name = settings?.general.schoolName || 'School';
  return {
    metadataBase: new URL(env.SITE_URL),
    title: { default: seo.defaultTitle || name, template: seo.titleTemplate && seo.titleTemplate.includes('%s') ? seo.titleTemplate : `%s | ${name}` },
    description: seo.defaultDescription || settings?.general.tagline || undefined,
    keywords: seo.keywords || undefined,
    icons: settings?.general.favicon ? { icon: settings.general.favicon } : undefined,
    verification: seo.googleVerification ? { google: seo.googleVerification } : undefined,
    robots: seo.robotsIndex === false ? { index: false, follow: false } : undefined,
  };
}

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0c2a5c' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
