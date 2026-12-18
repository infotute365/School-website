import { notFound } from 'next/navigation';
import { getPageForRender, getDynamicData, getSiteSettings } from '@/lib/site.js';
import { dynamicNeeds } from '@/lib/sections.js';
import { getSession } from '@/lib/auth.js';
import { can } from '@/lib/permissions.js';
import PageCanvas from '@/components/editor/PageCanvas.jsx';

// Server wrapper used by the homepage and every page-builder page.
export async function BuilderPage({ slug, searchParams = {} }) {
  const wanted = String(searchParams.preview || '');
  let mode = 'live';
  let session = null;
  if (wanted || slug !== 'home') session = await getSession();
  if (wanted && session && can(session, 'pages')) {
    if (wanted === 'draft') mode = 'draft';
    else if (wanted.startsWith('cr:') && can(session, 'approve')) mode = wanted;
  }
  let page = await getPageForRender(slug, mode);
  if (!page) notFound();
  if (page.hidden) {
    // Unpublished / hidden pages are only reachable by editors (so a brand-new page can be built before it goes live)
    if (!session || !can(session, 'pages')) notFound();
  }
  const [settings, data] = await Promise.all([getSiteSettings(), getDynamicData(dynamicNeeds(page.sections))]);
  return (
    <PageCanvas
      slug={slug}
      path={slug === 'home' ? '/' : `/${slug}`}
      liveSections={page.sections}
      data={data}
      settings={settings}
    />
  );
}

export async function pageMetadataSource(slug) {
  const page = await getPageForRender(slug, 'live');
  if (!page || page.hidden) return null;
  return page;
}
