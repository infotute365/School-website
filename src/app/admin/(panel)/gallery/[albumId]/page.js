import AlbumPhotos from '@/components/admin/AlbumPhotos.jsx';
export const metadata = { title: 'Album photos' };
export default function Page({ params }) { return <AlbumPhotos albumId={params.albumId} />; }
