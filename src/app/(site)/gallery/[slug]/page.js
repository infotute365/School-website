import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { GalleryAlbum, GalleryImage } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, EmptyState } from '@/components/ui.jsx';
import { GalleryGrid } from '@/components/site/GalleryGrid.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { fmtDate } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const a = await GalleryAlbum.findOne({ slug, published: true }).lean();
  if (!a) return null;
  const imgs = await GalleryImage.find({ album: a._id, pending: { $ne: true } }).sort({ order: 1, createdAt: 1 }).lean();
  return { album: plain(a), images: imgs.map(plain) };
}

export async function generateMetadata({ params }) {
  const d = await load(params.slug);
  if (!d) return { title: 'Album not found' };
  return buildMetadata({ title: d.album.title, description: d.album.description, image: d.album.cover, path: `/gallery/${d.album.slug}` });
}

export default async function Album({ params }) {
  const d = await load(params.slug);
  if (!d) notFound();
  const { album, images } = d;
  return (
    <>
      <PageHero title={album.title} subtitle={album.description} eyebrow={album.category} crumbs={[{ label: 'Gallery', href: '/gallery' }, { label: album.title }]} />
      <Container className="relative py-12">
        <EditRecord resource="albums" id={album.id} className="right-4 top-0" />
        {album.eventDate && <p className="mb-6 text-sm text-slate-500">📅 {fmtDate(album.eventDate)} · {images.length} item{images.length === 1 ? '' : 's'}</p>}
        {!images.length ? <EmptyState title="No photos in this album yet" /> : <GalleryGrid items={images} columns={3} />}
        <p className="mt-10"><Link href="/gallery" className="link">← All albums</Link></p>
      </Container>
    </>
  );
}
