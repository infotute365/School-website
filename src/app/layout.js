import './globals.css';
import { env } from '@/lib/env.js';
import { getSeo, getSiteSettings } from '@/lib/site.js';
import { themeCss, resolveTheme, scale } from '@/lib/theme.js';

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

export async function generateViewport() {
  let color = '#0c2a5c';
  try { color = scale(resolveTheme((await getSiteSettings()).theme).primary, 'primary')[900]; } catch { /* default */ }
  return { width: 'device-width', initialScale: 1, themeColor: color };
}

export default async function RootLayout({ children }) {
  let css = '';
  try { css = themeCss((await getSiteSettings()).theme); } catch { /* database offline: stylesheet defaults apply */ }
  return (
    <html lang="en">
      <body>
        {css && <style id="site-theme" dangerouslySetInnerHTML={{ __html: css }} />}
        {children}
      </body>
    </html>
  );
}
