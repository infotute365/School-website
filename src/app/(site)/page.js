import { BuilderPage, pageMetadataSource } from '@/components/site/BuilderPage.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { getSeo, getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const [p, seo, s] = await Promise.all([pageMetadataSource('home'), getSeo(), getSiteSettings()]);
  return buildMetadata({ absolute: p?.seo?.title || seo.defaultTitle || s.general.schoolName, description: p?.seo?.description, image: p?.seo?.ogImage, path: '/' });
}

export default function Home({ searchParams }) {
  return <BuilderPage slug="home" searchParams={searchParams} />;
}
