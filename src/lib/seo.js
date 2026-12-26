import { getSeo, getSiteSettings } from './site.js';
import { env } from './env.js';
import { excerpt } from './utils.js';
import { splitFocus } from './imageFocus.js';

// Per-page <head> data. Precedence: per-URL override (Settings → SEO) → page's own values → site defaults.
export async function buildMetadata({ title, absolute, description, path = '/', image, type = 'website', noindex = false } = {}) {
  const [seo, settings] = await Promise.all([getSeo(), getSiteSettings()]);
  const ov = (seo.overrides || []).find((o) => o.path === path) || {};
  const t = ov.title || title || '';
  const d = excerpt(ov.description || description || seo.defaultDescription || settings.general.tagline || '', 160);
  const img = ov.ogImage || image || seo.ogImage || settings.general.logo || '';
  const abs = (u) => { u = splitFocus(u || '').src; return u && u.startsWith('/') ? env.SITE_URL + u : u; };
  return {
    title: absolute ? { absolute } : t || undefined,
    description: d || undefined,
    alternates: { canonical: env.SITE_URL + path },
    robots: noindex || seo.robotsIndex === false ? { index: false, follow: false } : undefined,
    openGraph: { title: t || seo.defaultTitle || settings.general.schoolName, description: d || undefined, url: env.SITE_URL + path, type, siteName: settings.general.schoolName, images: img ? [{ url: abs(img) }] : undefined },
    twitter: { card: img ? 'summary_large_image' : 'summary', title: t || settings.general.schoolName, description: d || undefined, images: img ? [abs(img)] : undefined },
  };
}
