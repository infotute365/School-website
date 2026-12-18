import { BuilderPage, pageMetadataSource } from '@/components/site/BuilderPage.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const p = await pageMetadataSource(params.slug);
  if (!p) return { title: 'Page not found', robots: { index: false } };
  return buildMetadata({ title: p.seo?.title || p.title, description: p.seo?.description, image: p.seo?.ogImage, path: `/${p.slug}` });
}

export default function CustomPage({ params, searchParams }) {
  return <BuilderPage slug={params.slug} searchParams={searchParams} />;
}
